"""v2.10 tests: quiet hours in local mode (cloud parity).

Run: python -m unittest discover -s tests -v
"""

import sys
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import (  # noqa: E402
    ConfigError, PresenceEngine, in_quiet_hours, parse_hhmm, validate_config,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}


def at(hour, minute=0):
    return datetime(2026, 12, 12, hour, minute).timestamp()


def quiet_cfg(start="23:00", end="07:00", enabled=True):
    return dict(BASE, quiet_hours={"enabled": enabled, "start": start, "end": end})


class FakePresence:
    def __init__(self, client_id):
        self.updates = []
        self.clears = 0
        self.closed = False

    def connect(self):
        pass

    def update(self, **kwargs):
        self.updates.append(kwargs)

    def clear(self):
        self.clears += 1

    def close(self):
        self.closed = True


class TestParseAndWindow(unittest.TestCase):
    def test_parse_hhmm(self):
        self.assertEqual(parse_hhmm("23:00"), 23 * 60)
        self.assertEqual(parse_hhmm("7:05"), 7 * 60 + 5)
        self.assertEqual(parse_hhmm("00:00"), 0)
        for bad in ("24:00", "23:60", "11pm", "", None, 2300):
            self.assertIsNone(parse_hhmm(bad), repr(bad))

    def test_wraps_midnight(self):
        cfg = quiet_cfg()
        self.assertFalse(in_quiet_hours(cfg, at(22, 59)))
        self.assertTrue(in_quiet_hours(cfg, at(23, 0)))   # start inclusive
        self.assertTrue(in_quiet_hours(cfg, at(0, 30)))
        self.assertTrue(in_quiet_hours(cfg, at(6, 59)))
        self.assertFalse(in_quiet_hours(cfg, at(7, 0)))   # end exclusive
        self.assertFalse(in_quiet_hours(cfg, at(12, 0)))

    def test_same_day_window_and_disabled(self):
        cfg = quiet_cfg("13:00", "14:30")
        self.assertTrue(in_quiet_hours(cfg, at(13, 30)))
        self.assertFalse(in_quiet_hours(cfg, at(14, 30)))
        self.assertFalse(in_quiet_hours(quiet_cfg(enabled=False), at(23, 30)))
        self.assertFalse(in_quiet_hours(BASE, at(23, 30)))


class TestValidation(unittest.TestCase):
    def test_valid_shapes(self):
        validate_config(quiet_cfg())
        validate_config(quiet_cfg(enabled=False, start="bad", end="bad"))
        validate_config(dict(BASE, quiet_hours={"enabled": False}))

    def test_invalid_rejected(self):
        for bad in (quiet_cfg("25:00", "07:00"), quiet_cfg("23:00", "7am"),
                    quiet_cfg("23:00", "23:00"),
                    dict(BASE, quiet_hours="23-7"),
                    dict(BASE, quiet_hours={"enabled": True, "start": "23:00",
                                            "end": "07:00", "days": [1]})):
            with self.assertRaises(ConfigError, msg=repr(bad)):
                validate_config(bad)


class TestEngineQuietHours(unittest.TestCase):
    def make(self, cfg):
        fakes = []
        clock = {"now": at(22, 0)}
        engine = PresenceEngine(
            cfg,
            presence_factory=lambda cid: fakes.append(FakePresence(cid)) or fakes[-1],
            clock=lambda: clock["now"])
        return engine, fakes, clock

    def test_hides_and_returns_by_itself(self):
        engine, fakes, clock = self.make(quiet_cfg())
        engine.start(background=False)
        engine.tick(at(22, 0))
        self.assertEqual(len(fakes[0].updates), 1)
        clock["now"] = at(23, 30)
        engine.tick(at(23, 30))
        self.assertTrue(engine.running)          # armed, not stopped
        self.assertTrue(engine.quiet)
        self.assertEqual(fakes[0].clears, 1)
        engine.tick(at(23, 31))                  # stays hidden, no spam
        self.assertEqual(fakes[0].clears, 1)
        self.assertEqual(len(fakes[0].updates), 1)
        self.assertTrue(engine.status()["quiet"])
        clock["now"] = at(7, 0)
        engine.tick(at(7, 0))                    # window over: back live
        self.assertFalse(engine.quiet)
        self.assertEqual(len(fakes[0].updates), 2)
        self.assertFalse(engine.status()["quiet"])

    def test_start_inside_quiet_stays_hidden(self):
        engine, fakes, clock = self.make(quiet_cfg())
        clock["now"] = at(1, 0)
        engine.start(background=False)
        engine.tick(at(1, 0))
        self.assertTrue(engine.running)
        self.assertTrue(engine.quiet)
        self.assertEqual(fakes, [])              # never even connected
        engine.tick(at(7, 0))
        self.assertEqual(len(fakes[0].updates), 1)


if __name__ == "__main__":
    unittest.main()
