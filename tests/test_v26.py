"""v2.6 tests: cloud-parity placeholders + AutoStop in local mode.

Run: python -m unittest discover -s tests -v
"""

import sys
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import (  # noqa: E402
    ConfigError, PresenceEngine, build_activity, format_duration,
    render_placeholders, validate_config,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}
# Local-time anchor so date/greeting assertions hold in any timezone.
NOW = datetime(2026, 12, 12, 9, 30).timestamp()  # a Saturday morning


class FakePresence:
    def __init__(self, client_id):
        self.updates = []
        self.cleared = False
        self.closed = False

    def connect(self):
        pass

    def update(self, **kwargs):
        self.updates.append(kwargs)

    def clear(self):
        self.cleared = True

    def close(self):
        self.closed = True


class TestParityPlaceholders(unittest.TestCase):
    def render(self, text, now=NOW, start=None):
        return render_placeholders(text, now, NOW - 3900 if start is None else start)

    def test_greeting_by_hour(self):
        cases = [(2, "Good night"), (9, "Good morning"), (14, "Good afternoon"),
                 (19, "Good evening"), (22, "Good night")]
        for hour, expected in cases:
            now = datetime(2026, 12, 12, hour).timestamp()
            self.assertEqual(self.render("{greeting}", now=now), expected, hour)

    def test_countdown_countup_age(self):
        self.assertEqual(self.render("{countdown:2026-12-25}"), "13 days left")
        self.assertEqual(self.render("{countdown:2026-12-12}"), "today")
        self.assertEqual(self.render("{countdown:2026-12-01}"), "11 days ago")
        self.assertEqual(self.render("{countup:2026-12-01}"), "11 days")
        self.assertEqual(self.render("{countup:2027-01-01}"), "0 days")
        self.assertEqual(self.render("{age:2004-04-04}"), "22")
        self.assertEqual(self.render("{age:2004-12-25}"), "21")  # birthday not yet

    def test_invalid_date_renders_empty_not_fake(self):
        self.assertEqual(self.render("Party {countdown:2026-13-40} soon"),
                         "Party soon")
        self.assertEqual(self.render("{age:9999-99-99}"), "")

    def test_uptime_session_compact_elapsed_clock(self):
        self.assertEqual(format_duration(300), "5m")
        self.assertEqual(format_duration(3900), "1h 5m")
        self.assertEqual(format_duration(2 * 86400 + 3 * 3600), "2d 3h")
        self.assertEqual(self.render("{uptime} {session} {elapsed}"),
                         "1h 5m 1h 5m 1:05:00")

    def test_random_stable_within_bucket(self):
        text = "{random:alpha,beta,gamma}"
        first = self.render(text, now=NOW)
        self.assertIn(first, ("alpha", "beta", "gamma"))
        # Same 2-minute bucket -> same pick, no flicker between re-posts.
        bucket_start = NOW - (NOW % 120)
        self.assertEqual(self.render(text, now=bucket_start), first)
        self.assertEqual(self.render(text, now=bucket_start + 119), first)
        self.assertEqual(self.render("{random:}"), "")
        self.assertEqual(self.render("{random:only}"), "only")

    def test_empty_render_omits_activity_field(self):
        # Since v2.26 validate_config refuses the impossible date up
        # front; build_activity still omits a field that renders empty
        # (e.g. {weather} with no city) instead of sending "".
        cfg = dict(BASE, details="{countdown:2026-13-40}",
                   state="still here")
        act = build_activity(cfg, now=NOW, session_start=NOW)
        self.assertNotIn("details", act)
        self.assertEqual(act["state"], "still here")


class TestAutoStop(unittest.TestCase):
    def make(self, cfg):
        fakes = []
        clock = {"now": 1000.0}
        engine = PresenceEngine(
            cfg,
            presence_factory=lambda cid: fakes.append(FakePresence(cid)) or fakes[-1],
            clock=lambda: clock["now"])
        return engine, fakes, clock

    def test_validation(self):
        validate_config(dict(BASE, autostop_minutes=0))
        validate_config(dict(BASE, autostop_minutes=43200))
        for bad in (-1, 43201, "60", True):
            with self.assertRaises(ConfigError, msg=repr(bad)):
                validate_config(dict(BASE, autostop_minutes=bad))
        with self.assertRaises(ConfigError):  # not a rotator-entry key
            validate_config(dict(BASE, rotator={"enabled": True, "entries": [
                {"autostop_minutes": 5}]}))

    def test_stops_and_clears_at_limit(self):
        engine, fakes, _ = self.make(dict(BASE, autostop_minutes=30))
        engine.start(background=False)
        engine.tick(1000)
        self.assertTrue(engine.running)
        engine.tick(1000 + 29 * 60)
        self.assertTrue(engine.running)
        engine.tick(1000 + 30 * 60)
        self.assertFalse(engine.running)
        self.assertTrue(engine.auto_stopped)
        self.assertTrue(fakes[0].cleared)
        self.assertTrue(fakes[0].closed)
        status = engine.status()
        self.assertTrue(status["auto_stopped"])
        self.assertEqual(status["autostop_minutes"], 30)

    def test_zero_means_never_and_restart_resets(self):
        engine, fakes, _ = self.make(dict(BASE, autostop_minutes=0))
        engine.start(background=False)
        engine.tick(1000 + 10 * 86400)
        self.assertTrue(engine.running)
        engine.apply_config(dict(BASE, autostop_minutes=1))
        engine.tick(1000 + 10 * 86400)  # limit already passed -> stops
        self.assertTrue(engine.auto_stopped)
        engine.start(background=False)  # restart clears the flag + timer
        self.assertFalse(engine.auto_stopped)
        self.assertTrue(engine.running)


if __name__ == "__main__":
    unittest.main()
