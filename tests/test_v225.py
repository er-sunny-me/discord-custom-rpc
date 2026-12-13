"""v2.25 tests: AutoStop deadline preview (local + status + dashboard).

Run: python -m unittest discover -s tests -v
"""

import unittest
from datetime import datetime
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent.parent))

from dashboard_ui import DASHBOARD_HTML  # noqa: E402
from main import (  # noqa: E402
    PresenceEngine, autostop_deadline, format_autostop,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}


def at(day, hour, minute=0, second=0):
    # December 2026: 14=Mon, 15=Tue, 20=Sun, 21=Mon.
    return datetime(2026, 12, day, hour, minute, second).timestamp()


class TestAutostopDeadline(unittest.TestCase):
    def test_deadline_counts_from_session_start(self):
        cfg = dict(BASE, autostop_minutes=150)
        self.assertEqual(autostop_deadline(cfg, at(14, 12)),
                         at(14, 14, 30))

    def test_off_or_invalid_is_none(self):
        for cfg in (dict(BASE), dict(BASE, autostop_minutes=0),
                    dict(BASE, autostop_minutes=-5),
                    dict(BASE, autostop_minutes=43201),
                    dict(BASE, autostop_minutes="60"),
                    dict(BASE, autostop_minutes=True)):
            self.assertIsNone(autostop_deadline(cfg, at(14, 12)), cfg)

    def test_labels_today_tomorrow_weekday_and_date(self):
        # Same wall clock, same label as cloud mode (cloud/test).
        self.assertEqual(format_autostop(at(14, 14, 30), at(14, 13, 25)),
                         "status stops at 14:30 today (in 1h 5m)")
        self.assertEqual(format_autostop(at(15, 7), at(14, 23, 30)),
                         "status stops at 07:00 tomorrow (in 7h 30m)")
        self.assertEqual(format_autostop(at(20, 9), at(14, 12)),
                         "status stops at 09:00 Sunday (in 5d 21h)")
        # Beyond a week a weekday would be ambiguous: name the date.
        self.assertEqual(format_autostop(at(21, 12), at(14, 12)),
                         "status stops at 12:00 on 2026-12-21 (in 7d 0h)")

    def test_under_a_minute_and_overdue(self):
        self.assertEqual(format_autostop(at(14, 12, 0, 30), at(14, 12)),
                         "status stops at 12:00 today (in under a minute)")
        overdue = ("AutoStop time has passed — "
                   "status stops on the next check")
        # Exactly at the deadline the engine already stops (>=).
        self.assertEqual(format_autostop(at(14, 12), at(14, 12)), overdue)
        self.assertEqual(format_autostop(at(14, 11), at(14, 12)), overdue)


class TestAutostopStatusField(unittest.TestCase):
    def make(self, cfg, now):
        clock = {"now": now}
        engine = PresenceEngine(
            cfg, presence_factory=lambda cid: None,
            clock=lambda: clock["now"])
        return engine, clock

    def test_running_shows_deadline_stopped_and_off_show_none(self):
        engine, clock = self.make(dict(BASE, autostop_minutes=150),
                                  at(14, 12))
        self.assertIsNone(engine.status()["autostop_next"])  # not started
        engine.start(background=False)
        clock["now"] = at(14, 13, 25)
        nxt = engine.status()["autostop_next"]
        self.assertEqual(nxt["at"], at(14, 14, 30))
        self.assertEqual(nxt["in_seconds"], 65 * 60)
        self.assertFalse(nxt["overdue"])
        self.assertEqual(nxt["label"],
                         "status stops at 14:30 today (in 1h 5m)")
        engine.stop()
        self.assertIsNone(engine.status()["autostop_next"])

        off, _ = self.make(dict(BASE), at(14, 12))
        off.start(background=False)
        self.assertIsNone(off.status()["autostop_next"])

    def test_lowering_autostop_mid_session_previews_overdue(self):
        engine, clock = self.make(dict(BASE, autostop_minutes=0),
                                  at(14, 12))
        engine.start(background=False)
        clock["now"] = at(14, 13)  # an hour in
        engine.apply_config(dict(BASE, autostop_minutes=30))
        nxt = engine.status()["autostop_next"]
        self.assertTrue(nxt["overdue"])
        self.assertEqual(nxt["in_seconds"], -30 * 60)
        self.assertIn("next check", nxt["label"])

    def test_dashboard_has_the_line(self):
        self.assertIn('id="autostop_next"', DASHBOARD_HTML)
        self.assertIn("s.autostop_next", DASHBOARD_HTML)
        self.assertIn("counts from when you press Start", DASHBOARD_HTML)


if __name__ == "__main__":
    unittest.main()
