"""v2.24 tests: quiet-hours next-transition preview (local + status).

Run: python -m unittest discover -s tests -v
"""

import unittest
from datetime import datetime
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent.parent))

from dashboard_ui import DASHBOARD_HTML  # noqa: E402
from main import (  # noqa: E402
    PresenceEngine, format_quiet_transition, in_quiet_hours,
    next_quiet_transition,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}


def at(day, hour, minute=0, second=0):
    # December 2026: 11=Fri, 12=Sat, 13=Sun, 14=Mon, 15=Tue.
    return datetime(2026, 12, day, hour, minute, second).timestamp()


def cfg(days=None, start="23:00", end="07:00", enabled=True):
    quiet = {"enabled": enabled, "start": start, "end": end}
    if days is not None:
        quiet["days"] = days
    return dict(BASE, quiet_hours=quiet)


class TestNextQuietTransition(unittest.TestCase):
    def test_hides_tonight_then_returns_tomorrow(self):
        c = cfg()
        self.assertEqual(next_quiet_transition(c, at(14, 17, 50)),
                         (at(14, 23, 0), True))
        self.assertEqual(next_quiet_transition(c, at(14, 23, 30)),
                         (at(15, 7, 0), False))

    def test_after_midnight_returns_today(self):
        # Yesterday's window is still open at 03:00.
        self.assertEqual(next_quiet_transition(cfg(), at(15, 3, 0)),
                         (at(15, 7, 0), False))

    def test_boundaries_already_landed_are_not_next(self):
        c = cfg()
        # Exactly at start: already hidden, next is the return.
        self.assertTrue(in_quiet_hours(c, at(14, 23, 0)))
        self.assertEqual(next_quiet_transition(c, at(14, 23, 0)),
                         (at(15, 7, 0), False))
        # Exactly at end: already back, next is tonight's hide.
        self.assertFalse(in_quiet_hours(c, at(15, 7, 0)))
        self.assertEqual(next_quiet_transition(c, at(15, 7, 0)),
                         (at(15, 23, 0), True))
        # Seconds count: 30s before the hide is still "hides next".
        self.assertEqual(next_quiet_transition(c, at(14, 22, 59, 30)),
                         (at(14, 23, 0), True))

    def test_weekdays_only_weekend_preview(self):
        c = cfg(days=[1, 2, 3, 4, 5])
        # Friday night: hidden, returns Saturday morning.
        self.assertEqual(next_quiet_transition(c, at(11, 23, 30)),
                         (at(12, 7, 0), False))
        # Saturday morning inside Friday's window: still the return.
        self.assertEqual(next_quiet_transition(c, at(12, 3, 0)),
                         (at(12, 7, 0), False))
        # Saturday daytime: no Saturday-night hide — next is Monday.
        self.assertEqual(next_quiet_transition(c, at(12, 12, 0)),
                         (at(14, 23, 0), True))
        # Sunday night visible too.
        self.assertEqual(next_quiet_transition(c, at(13, 23, 30)),
                         (at(14, 23, 0), True))

    def test_same_day_window(self):
        c = cfg(start="13:00", end="14:00")
        self.assertEqual(next_quiet_transition(c, at(14, 12, 0)),
                         (at(14, 13, 0), True))
        self.assertEqual(next_quiet_transition(c, at(14, 13, 30)),
                         (at(14, 14, 0), False))
        self.assertEqual(next_quiet_transition(c, at(14, 14, 0)),
                         (at(15, 13, 0), True))

    def test_off_or_invalid_is_none(self):
        self.assertIsNone(next_quiet_transition(BASE, at(14, 12)))
        self.assertIsNone(next_quiet_transition(
            cfg(enabled=False), at(14, 12)))
        self.assertIsNone(next_quiet_transition(
            cfg(start="23:00", end="23:00"), at(14, 12)))
        self.assertIsNone(next_quiet_transition(
            cfg(start="junk"), at(14, 12)))
        self.assertIsNone(next_quiet_transition(
            cfg(days=[]), at(14, 12)))

    def test_label_wording(self):
        now = at(14, 17, 50)
        epoch, hides = next_quiet_transition(cfg(), now)
        self.assertEqual(format_quiet_transition(epoch, hides, now),
                         "status hides at 23:00 today (in 5h 10m)")
        now = at(14, 23, 30)
        epoch, hides = next_quiet_transition(cfg(), now)
        self.assertEqual(format_quiet_transition(epoch, hides, now),
                         "status returns at 07:00 tomorrow (in 7h 30m)")
        # Weekend lookahead names the weekday.
        now = at(12, 12, 0)
        epoch, hides = next_quiet_transition(cfg(days=[1, 2, 3, 4, 5]), now)
        self.assertEqual(format_quiet_transition(epoch, hides, now),
                         "status hides at 23:00 Monday (in 2d 11h)")


class TestStatusAndDashboard(unittest.TestCase):
    def test_status_carries_quiet_next(self):
        now = at(14, 17, 50)
        engine = PresenceEngine(cfg(), clock=lambda: now)
        qn = engine.status()["quiet_next"]
        self.assertEqual(qn["hides"], True)
        self.assertEqual(qn["at"], at(14, 23, 0))
        self.assertEqual(qn["label"],
                         "status hides at 23:00 today (in 5h 10m)")
        off = PresenceEngine(BASE, clock=lambda: now)
        self.assertIsNone(off.status()["quiet_next"])

    def test_dashboard_shows_the_line(self):
        self.assertIn('id="quiet_next"', DASHBOARD_HTML)
        self.assertIn("s.quiet_next", DASHBOARD_HTML)


if __name__ == "__main__":
    unittest.main()
