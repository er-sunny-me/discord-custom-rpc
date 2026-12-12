"""v2.9 tests: per-entry rotator durations (local mode)."""

import json
import unittest

from main import ConfigError, PresenceEngine, Rotator, merge_entry, validate_config

BASE = {"client_id": "123456789", "details": "Base", "state": "Idle"}


def cfg(entries, interval=30):
    return validate_config(json.loads(json.dumps(dict(
        BASE, rotator={"enabled": True, "interval_seconds": interval,
                       "entries": entries}))))


class TestEntryDurations(unittest.TestCase):
    def test_mixed_durations_cycle(self):
        rot = Rotator(cfg([{"details": "Flash", "duration_seconds": 10},
                           {"details": "Hold", "duration_seconds": 300},
                           {"details": "Default"}]))  # 30s interval
        self.assertEqual(rot.durations, [10, 300, 30])
        self.assertEqual(rot.cycle, 340)
        got = [rot.config_at(BASE, t)["details"]
               for t in (0, 9, 10, 309, 310, 339, 340, 350)]
        self.assertEqual(got, ["Flash", "Flash", "Hold", "Hold",
                               "Default", "Default", "Flash", "Hold"])

    def test_seconds_until_next_uses_entry_duration(self):
        rot = Rotator(cfg([{"details": "Flash", "duration_seconds": 10},
                           {"details": "Hold", "duration_seconds": 300}]))
        self.assertEqual(rot.seconds_until_next(0), 10)
        self.assertEqual(rot.seconds_until_next(4), 6)
        self.assertEqual(rot.seconds_until_next(10), 300)
        self.assertEqual(rot.seconds_until_next(309), 1)
        self.assertEqual(rot.seconds_until_next(310), 10)  # wrapped

    def test_no_durations_keeps_old_fixed_interval(self):
        rot = Rotator(cfg([{"details": "One"}, {"details": "Two"}]))
        self.assertEqual([rot.index_at(t) for t in (0, 29, 30, 60)], [0, 0, 1, 0])
        self.assertEqual(rot.seconds_until_next(10), 20)

    def test_duration_is_not_an_activity_field(self):
        merged = merge_entry(BASE, {"details": "X", "duration_seconds": 60})
        self.assertNotIn("duration_seconds", merged)
        rot = Rotator(cfg([{"details": "X", "duration_seconds": 60}]))
        self.assertNotIn("duration_seconds", rot.entries[0])

    def test_duration_validation(self):
        for bad in (0, 4, 86401, "60", True):
            with self.assertRaises(ConfigError, msg=repr(bad)):
                cfg([{"details": "X", "duration_seconds": bad}])
        cfg([{"details": "X", "duration_seconds": 5}])       # min ok
        cfg([{"details": "X", "duration_seconds": 86400}])   # max ok
        with self.assertRaises(ConfigError):  # typo still caught
            cfg([{"details": "X", "duration_second": 60}])

    def test_engine_status_reports_durations_and_next(self):
        engine = PresenceEngine(
            cfg([{"details": "Flash", "duration_seconds": 10},
                 {"details": "Hold", "duration_seconds": 300}]),
            presence_factory=lambda cid: None, clock=lambda: 1000.0)
        engine.start(background=False)
        status = engine.status()["rotator"]
        self.assertEqual(status["durations"], [10, 300])
        self.assertEqual(status["cycle_seconds"], 310)
        self.assertEqual(status["index"], 0)
        self.assertEqual(status["next_in_seconds"], 10)


if __name__ == "__main__":
    unittest.main()
