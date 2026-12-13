"""v2.20 tests: deleting a profile cleans its scheduled switches.

Run: python -m unittest discover -s tests -v
"""

import json
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent.parent))

import main as main_module  # noqa: E402
from main import (  # noqa: E402
    DashboardContext, PresenceEngine, handle_api, list_profiles,
    load_config, save_config, save_profile, schedule_without_profile,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}
SCHEDULE = [{"time": "09:00", "profile": "work", "days": [1, 2, 3, 4, 5]},
            {"time": "13:00", "profile": "work"},
            {"time": "18:00", "profile": "chill"}]


def at(day, hour, minute=0):
    # December 2026: 14=Mon.
    return datetime(2026, 12, day, hour, minute).timestamp()


class FakePresence:
    def __init__(self, client_id):
        self.updates = []

    def connect(self):
        pass

    def update(self, **kwargs):
        self.updates.append(kwargs)

    def clear(self):
        pass

    def close(self):
        pass


def make_engine(profiles, clock):
    engine = PresenceEngine(
        dict(BASE, profile_schedule=json.loads(json.dumps(SCHEDULE))),
        presence_factory=FakePresence, clock=lambda: clock["now"],
        profile_loader=lambda name: json.loads(json.dumps(profiles[name])))
    engine.start(background=False)
    return engine


class TestScheduleWithoutProfile(unittest.TestCase):
    def test_switches_removed_and_input_untouched(self):
        schedule = json.loads(json.dumps(SCHEDULE))
        kept, removed = schedule_without_profile(schedule, "work")
        self.assertEqual(removed, 2)
        self.assertEqual([e["profile"] for e in kept], ["chill"])
        self.assertEqual(schedule, SCHEDULE)  # pure

    def test_no_references(self):
        kept, removed = schedule_without_profile(SCHEDULE, "ghost")
        self.assertEqual(removed, 0)
        self.assertEqual(kept, SCHEDULE)
        self.assertEqual(schedule_without_profile(None, "work"), ([], 0))


class TestEngineDelete(unittest.TestCase):
    def test_delete_latest_boundary_does_not_jump_to_previous(self):
        profiles = {"work": dict(BASE, details="Working"),
                    "chill": dict(BASE, details="Chilling")}
        clock = {"now": at(14, 10, 0)}
        engine = make_engine(profiles, clock)
        engine.tick(at(14, 10, 0))  # catch up: work boundary fired
        self.assertEqual(engine.config["details"], "Working")
        self.assertEqual(engine.scheduled_profile, "work")
        # Delete the live scheduled profile: its switches go, but the
        # status must NOT jump to yesterday's chill boundary, and no
        # switch to the deleted profile is ever attempted again.
        del profiles["work"]
        removed = engine.note_profile_deleted("work", now=at(14, 10, 5))
        self.assertEqual(removed, 2)
        self.assertEqual(
            [e["profile"] for e in engine.config["profile_schedule"]],
            ["chill"])
        self.assertIsNone(engine.scheduled_profile)
        clock["now"] = at(14, 12, 0)
        engine.tick(at(14, 12, 0))
        self.assertEqual(engine.config["details"], "Working")
        self.assertIsNone(engine.schedule_error)
        # The next remaining boundary still fires.
        clock["now"] = at(14, 18, 0)
        engine.tick(at(14, 18, 0))
        self.assertEqual(engine.config["details"], "Chilling")
        self.assertEqual(engine.scheduled_profile, "chill")

    def test_delete_unreferenced_keeps_fired_boundary(self):
        profiles = {"work": dict(BASE, details="Working"),
                    "chill": dict(BASE, details="Chilling")}
        clock = {"now": at(14, 10, 0)}
        engine = make_engine(profiles, clock)
        engine.tick(at(14, 10, 0))  # work boundary fired
        engine.apply_config(dict(BASE, details="Manual",
                                 profile_schedule=SCHEDULE))
        removed = engine.note_profile_deleted("ghost", now=at(14, 10, 5))
        self.assertEqual(removed, 0)
        clock["now"] = at(14, 12, 0)
        engine.tick(at(14, 12, 0))  # manual choice still sticks
        self.assertEqual(engine.config["details"], "Manual")
        clock["now"] = at(14, 13, 0)
        engine.tick(at(14, 13, 0))  # next boundary switches as before
        self.assertEqual(engine.config["details"], "Working")

    def test_delete_only_scheduled_profile(self):
        profiles = {"work": dict(BASE, details="Working")}
        clock = {"now": at(14, 10, 0)}
        engine = PresenceEngine(
            dict(BASE, profile_schedule=[{"time": "09:00",
                                          "profile": "work"}]),
            presence_factory=FakePresence, clock=lambda: clock["now"],
            profile_loader=lambda name: dict(profiles[name]))
        engine.start(background=False)
        engine.tick(at(14, 10, 0))
        self.assertEqual(engine.config["details"], "Working")
        removed = engine.note_profile_deleted("work", now=at(14, 10, 5))
        self.assertEqual(removed, 1)
        self.assertNotIn("profile_schedule", engine.config)
        clock["now"] = at(15, 10, 0)
        engine.tick(at(15, 10, 0))  # nothing left to fire, no error
        self.assertEqual(engine.config["details"], "Working")
        self.assertIsNone(engine.schedule_error)


class TestDeleteApiAndCli(unittest.TestCase):
    def test_api_delete_cleans_schedule_on_disk(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            profiles = root / "profiles"
            save_profile("work", dict(BASE, details="Working"), profiles)
            save_profile("chill", dict(BASE, details="Chilling"), profiles)
            config_path = root / "config.json"
            cfg = dict(BASE, profile_schedule=json.loads(json.dumps(SCHEDULE)))
            save_config(config_path, cfg)
            engine = PresenceEngine(cfg)
            ctx = DashboardContext(engine, config_path, profiles_dir=profiles)
            code, data = handle_api("POST", "/api/profile/delete",
                                    {"name": "work"}, ctx)
            self.assertEqual(code, 200)
            self.assertEqual(data["schedule_removed"], 2)
            self.assertEqual(data["profiles"], ["chill"])
            on_disk = load_config(config_path)["profile_schedule"]
            self.assertEqual([e["profile"] for e in on_disk], ["chill"])
            code, data = handle_api("POST", "/api/profile/delete",
                                    {"name": "ghost"}, ctx)
            self.assertEqual(code, 400)
            self.assertIn("not found", data["error"])

    def test_cli_delete_profile(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            profiles = root / "profiles"
            save_profile("work", dict(BASE, details="Working"), profiles)
            save_profile("chill", dict(BASE, details="Chilling"), profiles)
            config_path = root / "config.json"
            save_config(config_path,
                        dict(BASE, profile_schedule=json.loads(
                            json.dumps(SCHEDULE))))
            with mock.patch.object(main_module, "PROFILES_DIR", profiles):
                rc = main_module.main(["delete-profile", "work",
                                       "--config", str(config_path)])
                self.assertEqual(rc, 0)
                rc = main_module.main(["delete-profile", "ghost",
                                       "--config", str(config_path)])
                self.assertEqual(rc, 1)
                # Deleting the last scheduled profile drops the key.
                rc = main_module.main(["delete-profile", "chill",
                                       "--config", str(config_path)])
                self.assertEqual(rc, 0)
            self.assertEqual(list_profiles(profiles), [])
            self.assertNotIn("profile_schedule", load_config(config_path))


if __name__ == "__main__":
    unittest.main()
