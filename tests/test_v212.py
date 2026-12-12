"""v2.12 tests: rotator shuffle (local mode).

The exact-order vectors are shared with cloud/test/lib.test.js — local,
cloud heartbeat, and both dashboard previews must deal the identical
order for the same (seed, cycle).
"""

import json
import unittest

from main import (ConfigError, PresenceEngine, Rotator, shuffle_order,
                  validate_config)

BASE = {"client_id": "123456789", "details": "Base", "state": "Idle"}


def cfg(entries, interval=30, shuffle=True):
    return validate_config(json.loads(json.dumps(dict(
        BASE, rotator={"enabled": True, "interval_seconds": interval,
                       "entries": entries, "shuffle": shuffle}))))


class TestShuffleOrder(unittest.TestCase):
    def test_exact_vectors_match_cloud(self):
        self.assertEqual(shuffle_order(5, 0, 0), [4, 2, 3, 0, 1])
        self.assertEqual(shuffle_order(5, 1, 0), [4, 3, 0, 1, 2])
        self.assertEqual(shuffle_order(5, 2, 0), [0, 1, 3, 2, 4])
        self.assertEqual(shuffle_order(5, 0, 1234567890), [0, 2, 1, 4, 3])
        self.assertEqual(shuffle_order(5, 3, 1234567890), [4, 0, 3, 1, 2])
        self.assertEqual(shuffle_order(5, 7, 42), [0, 3, 2, 4, 1])

    def test_every_entry_once_per_cycle_and_order_changes(self):
        orders = [shuffle_order(6, c, 99) for c in range(30)]
        for order in orders:
            self.assertEqual(sorted(order), list(range(6)))
        self.assertGreater(len({tuple(o) for o in orders}), 20)

    def test_never_same_entry_across_cycle_boundary(self):
        for count in (2, 3, 4, 5, 9, 20):
            for seed in (0, 1, 999, 1234567890):
                prev_last = None
                for cycle in range(200):
                    order = shuffle_order(count, cycle, seed)
                    if prev_last is not None:
                        self.assertNotEqual(order[0], prev_last,
                                            (count, seed, cycle))
                    prev_last = order[-1]

    def test_two_entries_just_alternate(self):
        orders = [shuffle_order(2, c, 7) for c in range(6)]
        self.assertEqual(orders, [[1, 0]] * 6)

    def test_single_and_empty(self):
        self.assertEqual(shuffle_order(1, 5, 3), [0])
        self.assertEqual(shuffle_order(0, 5, 3), [])


class TestShuffledRotator(unittest.TestCase):
    ENTRIES = [{"details": name} for name in ("A", "B", "C", "D", "E")]

    def test_plays_shuffled_order_each_cycle(self):
        rot = Rotator(cfg(self.ENTRIES), seed=0)
        # seed 0 cycle 0 order [4,2,3,0,1], cycle 1 [4,3,0,1,2]; 30s each
        got = [rot.config_at(BASE, t)["details"]
               for t in (0, 30, 60, 90, 120, 150, 180, 210, 240, 270)]
        self.assertEqual(got, ["E", "C", "D", "A", "B",
                               "E", "D", "A", "B", "C"])

    def test_durations_follow_their_entry_when_shuffled(self):
        rot = Rotator(cfg([{"details": "Flash", "duration_seconds": 10},
                           {"details": "Hold", "duration_seconds": 300},
                           {"details": "Default"}]), seed=0)
        order = rot.order_at(0)
        self.assertEqual(sorted(order), [0, 1, 2])
        # Walk the cycle: each entry holds exactly its own duration.
        t = 0
        for i in order:
            self.assertEqual(rot.index_at(t), i)
            self.assertEqual(rot.seconds_until_next(t), rot.durations[i])
            t += rot.durations[i]
        self.assertEqual(t, rot.cycle)

    def test_shuffle_off_keeps_plain_order(self):
        rot = Rotator(cfg(self.ENTRIES, shuffle=False), seed=0)
        self.assertEqual(rot.order_at(9999), [0, 1, 2, 3, 4])
        self.assertEqual([rot.index_at(t) for t in (0, 30, 60)], [0, 1, 2])

    def test_validation(self):
        for bad in ("yes", 1, [], {}):
            with self.assertRaises(ConfigError, msg=repr(bad)):
                cfg(self.ENTRIES, shuffle=bad)
        cfg(self.ENTRIES, shuffle=True)
        cfg(self.ENTRIES, shuffle=False)
        with self.assertRaises(ConfigError):  # typo still caught
            validate_config(dict(BASE, rotator={
                "enabled": True, "entries": self.ENTRIES, "shuffel": True}))

    def test_engine_status_reports_shuffle_and_order(self):
        engine = PresenceEngine(cfg(self.ENTRIES), clock=lambda: 1000.0)
        status = engine.status()["rotator"]
        self.assertTrue(status["shuffle"])
        self.assertEqual(sorted(status["order"]), [0, 1, 2, 3, 4])
        self.assertEqual(status["index"], status["order"][0])


if __name__ == "__main__":
    unittest.main()
