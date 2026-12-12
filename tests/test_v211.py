"""v2.11 tests: quiet-hours weekday selection (local + cloud shape).

Run: python -m unittest discover -s tests -v
"""

import sys
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import ConfigError, in_quiet_hours, validate_config  # noqa: E402

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}

# 2026-12-11 is a Friday, 12th Saturday, 13th Sunday, 14th Monday.
FRI, SAT, SUN, MON = 11, 12, 13, 14


def at(day, hour, minute=0):
    return datetime(2026, 12, day, hour, minute).timestamp()


def cfg(days=None, start="23:00", end="07:00"):
    quiet = {"enabled": True, "start": start, "end": end}
    if days is not None:
        quiet["days"] = days
    return dict(BASE, quiet_hours=quiet)


class TestQuietDays(unittest.TestCase):
    def test_weekdays_only_window(self):
        weekdays = cfg(days=[1, 2, 3, 4, 5])  # Mon-Fri starts
        self.assertTrue(in_quiet_hours(weekdays, at(FRI, 23, 30)))
        # Friday's window covers Saturday morning...
        self.assertTrue(in_quiet_hours(weekdays, at(SAT, 3)))
        # ...but Saturday night and Sunday morning stay visible.
        self.assertFalse(in_quiet_hours(weekdays, at(SAT, 23, 30)))
        self.assertFalse(in_quiet_hours(weekdays, at(SUN, 3)))
        self.assertFalse(in_quiet_hours(weekdays, at(SUN, 23, 30)))
        self.assertFalse(in_quiet_hours(weekdays, at(MON, 3)))
        self.assertTrue(in_quiet_hours(weekdays, at(MON, 23, 30)))

    def test_absent_days_means_every_day(self):
        every = cfg()
        self.assertTrue(in_quiet_hours(every, at(SAT, 23, 30)))
        self.assertTrue(in_quiet_hours(every, at(SUN, 3)))

    def test_non_wrapping_window_uses_same_day(self):
        lunch = cfg(days=[6], start="13:00", end="14:00")  # Saturdays only
        self.assertTrue(in_quiet_hours(lunch, at(SAT, 13, 30)))
        self.assertFalse(in_quiet_hours(lunch, at(SUN, 13, 30)))
        self.assertFalse(in_quiet_hours(lunch, at(SAT, 14, 0)))

    def test_junk_days_never_hide(self):
        self.assertFalse(in_quiet_hours(cfg(days=[9]), at(SAT, 23, 30)))
        self.assertFalse(in_quiet_hours(cfg(days="weekdays"), at(SAT, 23, 30)))

    def test_validation(self):
        ok = validate_config(cfg(days=[5, 1, 5, 3]))
        self.assertEqual(ok["quiet_hours"]["days"], [1, 3, 5])  # sorted, deduped
        validate_config(cfg())  # absent is fine
        for bad in ([], [7], [-1], ["mon"], [True], "weekdays", 5):
            with self.assertRaises(ConfigError, msg=repr(bad)):
                validate_config(cfg(days=bad))


if __name__ == "__main__":
    unittest.main()
