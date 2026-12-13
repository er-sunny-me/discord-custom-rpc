"""v2.21 tests: next scheduled switch preview (local + status + CLI).

Run: python -m unittest discover -s tests -v
"""

import json
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import (  # noqa: E402
    PresenceEngine, format_next_switch, next_schedule_entry,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}
SCHEDULE = [{"time": "09:00", "profile": "work", "days": [1, 2, 3, 4, 5]},
            {"time": "18:00", "profile": "chill"}]


def at(day, hour, minute=0, second=0):
    # December 2026: 11=Fri, 12=Sat, 13=Sun, 14=Mon, 15=Tue.
    return datetime(2026, 12, day, hour, minute, second).timestamp()


class TestNextEntry(unittest.TestCase):
    def cfg(self, schedule=SCHEDULE):
        return dict(BASE, profile_schedule=json.loads(json.dumps(schedule)))

    def test_soonest_boundary_wins(self):
        cfg = self.cfg()
        self.assertEqual(next_schedule_entry(cfg, at(14, 8, 59)),
                         (at(14, 9, 0), "work"))
        self.assertEqual(next_schedule_entry(cfg, at(14, 9, 1)),
                         (at(14, 18, 0), "chill"))
        self.assertEqual(next_schedule_entry(cfg, at(14, 18, 1)),
                         (at(15, 9, 0), "work"))

    def test_boundary_exactly_now_is_due_not_next(self):
        cfg = self.cfg()
        self.assertEqual(next_schedule_entry(cfg, at(14, 9, 0)),
                         (at(14, 18, 0), "chill"))
        self.assertEqual(next_schedule_entry(cfg, at(14, 9, 0, 30)),
                         (at(14, 18, 0), "chill"))

    def test_weekdays_only_looks_ahead_over_weekend(self):
        cfg = self.cfg([{"time": "09:00", "profile": "work",
                         "days": [1, 2, 3, 4, 5]}])
        # Friday after 09:00 -> Monday 09:00, not Saturday.
        self.assertEqual(next_schedule_entry(cfg, at(11, 10, 0)),
                         (at(14, 9, 0), "work"))
        # Saturday -> Monday too.
        self.assertEqual(next_schedule_entry(cfg, at(12, 10, 0)),
                         (at(14, 9, 0), "work"))

    def test_tie_last_listed_wins_like_due(self):
        cfg = self.cfg([{"time": "09:00", "profile": "first"},
                        {"time": "09:00", "profile": "second"}])
        self.assertEqual(next_schedule_entry(cfg, at(14, 8, 0)),
                         (at(14, 9, 0), "second"))

    def test_no_schedule_no_next(self):
        self.assertIsNone(next_schedule_entry(dict(BASE), at(14, 8, 0)))
        self.assertIsNone(next_schedule_entry(self.cfg([]), at(14, 8, 0)))

    def test_junk_entries_skipped(self):
        cfg = self.cfg([{"time": "9am", "profile": "work"},
                        {"time": "18:00", "profile": ""},
                        {"time": "18:00", "profile": "chill", "days": [9]}])
        # days [9] matches no weekday; nothing valid remains.
        self.assertIsNone(next_schedule_entry(cfg, at(14, 8, 0)))


class TestFormatNextSwitch(unittest.TestCase):
    def test_today_tomorrow_weekday(self):
        self.assertEqual(format_next_switch(at(14, 18, 0), "chill",
                                            at(14, 14, 48)),
                         "chill at 18:00 today (in 3h 12m)")
        self.assertEqual(format_next_switch(at(15, 9, 0), "work",
                                            at(14, 18, 1)),
                         "work at 09:00 tomorrow (in 14h 59m)")
        self.assertEqual(format_next_switch(at(14, 9, 0), "work",
                                            at(11, 10, 0)),
                         "work at 09:00 Monday (in 2d 23h)")

    def test_minutes_and_under_a_minute(self):
        self.assertEqual(format_next_switch(at(14, 9, 0), "work",
                                            at(14, 8, 15)),
                         "work at 09:00 today (in 45m)")
        self.assertEqual(format_next_switch(at(14, 9, 0), "work",
                                            at(14, 8, 59, 30)),
                         "work at 09:00 today (in under a minute)")


class TestStatusAndCli(unittest.TestCase):
    def test_status_carries_next_switch(self):
        cfg = dict(BASE, profile_schedule=json.loads(json.dumps(SCHEDULE)))
        engine = PresenceEngine(cfg, clock=lambda: at(14, 14, 48))
        nxt = engine.status()["next_scheduled_switch"]
        self.assertEqual(nxt["profile"], "chill")
        self.assertEqual(nxt["at"], at(14, 18, 0))
        self.assertEqual(nxt["label"], "chill at 18:00 today (in 3h 12m)")
        engine2 = PresenceEngine(dict(BASE), clock=lambda: at(14, 14, 48))
        self.assertIsNone(engine2.status()["next_scheduled_switch"])

    def test_profiles_cli_previews_next_switch(self):
        root = Path(__file__).parent.parent
        with tempfile.TemporaryDirectory() as tmp:
            config = Path(tmp) / "config.json"
            config.write_text(json.dumps(dict(
                BASE, profile_schedule=[{"time": "23:59",
                                         "profile": "chill"}])))
            out = subprocess.run(
                [sys.executable, str(root / "main.py"), "profiles",
                 "--config", str(config)],
                capture_output=True, text=True, cwd=root)
            self.assertEqual(out.returncode, 0, out.stderr)
            self.assertIn("Next scheduled switch: chill at 23:59",
                          out.stdout)
            # A broken config must not break the listing.
            config.write_text("{not json")
            out = subprocess.run(
                [sys.executable, str(root / "main.py"), "profiles",
                 "--config", str(config)],
                capture_output=True, text=True, cwd=root)
            self.assertEqual(out.returncode, 0, out.stderr)
            self.assertNotIn("Next scheduled switch", out.stdout)


if __name__ == "__main__":
    unittest.main()
