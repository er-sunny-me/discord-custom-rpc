"""v2.22 tests: duplicate a profile under a new name (local + API + CLI).

Run: python -m unittest discover -s tests -v
"""

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent.parent))

import main as main_module  # noqa: E402
from main import (  # noqa: E402
    ConfigError, DashboardContext, PresenceEngine, duplicate_profile,
    handle_api, list_profiles, load_config, load_profile, save_config,
    save_profile,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}
SCHEDULE = [{"time": "09:00", "profile": "work", "days": [1, 2, 3, 4, 5]},
            {"time": "18:00", "profile": "chill"}]


class TestDuplicateProfile(unittest.TestCase):
    def test_copy_matches_original_and_original_stays(self):
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp) / "profiles"
            save_profile("work", dict(BASE, details="Working",
                                      rotator={"enabled": True,
                                               "interval_seconds": 30,
                                               "entries": [
                                                   {"details": "A"},
                                                   {"details": "B"}]}),
                         profiles)
            old, new = duplicate_profile("work", "work2", profiles)
            self.assertEqual((old, new), ("work", "work2"))
            self.assertEqual(list_profiles(profiles), ["work", "work2"])
            self.assertEqual(load_profile("work2", profiles),
                             load_profile("work", profiles))
            # Editing the copy never edits the original.
            save_profile("work2", dict(BASE, details="Tweaked"), profiles)
            self.assertEqual(load_profile("work", profiles)["details"],
                             "Working")

    def test_copy_carries_no_schedule(self):
        # A hand-written profile file may hold a schedule; a saved
        # profile never does, and neither does its copy.
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp) / "profiles"
            profiles.mkdir(parents=True)
            save_config(profiles / "work.json",
                        dict(BASE, details="Working",
                             profile_schedule=json.loads(
                                 json.dumps(SCHEDULE))))
            duplicate_profile("work", "work2", profiles)
            self.assertNotIn("profile_schedule",
                             load_profile("work2", profiles))

    def test_refuses_missing_existing_same_and_invalid(self):
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp) / "profiles"
            save_profile("work", dict(BASE, details="Working"), profiles)
            save_profile("chill", dict(BASE, details="Chilling"), profiles)
            with self.assertRaisesRegex(ConfigError, "not found"):
                duplicate_profile("ghost", "work2", profiles)
            with self.assertRaisesRegex(ConfigError, "already exists"):
                duplicate_profile("work", "chill", profiles)
            with self.assertRaisesRegex(ConfigError, "already named"):
                duplicate_profile("work", "work", profiles)
            with self.assertRaises(ConfigError):
                duplicate_profile("work", "bad/name", profiles)
            with self.assertRaises(ConfigError):
                duplicate_profile("work", "x" * 41, profiles)
            # Refusals write nothing; the target is never overwritten.
            self.assertEqual(list_profiles(profiles), ["chill", "work"])
            self.assertEqual(load_profile("chill", profiles)["details"],
                             "Chilling")


class TestDuplicateApiAndCli(unittest.TestCase):
    def test_api_duplicate_leaves_status_and_schedule_alone(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            profiles = root / "profiles"
            save_profile("work", dict(BASE, details="Working"), profiles)
            config_path = root / "config.json"
            cfg = dict(BASE, profile_schedule=json.loads(
                json.dumps(SCHEDULE)))
            save_config(config_path, cfg)
            engine = PresenceEngine(cfg)
            ctx = DashboardContext(engine, config_path,
                                   profiles_dir=profiles)
            code, data = handle_api("POST", "/api/profile/duplicate",
                                    {"name": "work", "new_name": "work2"},
                                    ctx)
            self.assertEqual(code, 200)
            self.assertEqual(data["name"], "work2")
            self.assertEqual(data["source_name"], "work")
            self.assertEqual(data["profiles"], ["work", "work2"])
            # Live config + on-disk schedule still point at the original.
            self.assertEqual(
                [e["profile"] for e in engine.config["profile_schedule"]],
                ["work", "chill"])
            self.assertEqual(
                [e["profile"]
                 for e in load_config(config_path)["profile_schedule"]],
                ["work", "chill"])
            code, data = handle_api("POST", "/api/profile/duplicate",
                                    {"name": "work", "new_name": "work2"},
                                    ctx)
            self.assertEqual(code, 400)
            self.assertIn("already exists", data["error"])

    def test_cli_duplicate_profile(self):
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp) / "profiles"
            save_profile("work", dict(BASE, details="Working"), profiles)
            with mock.patch.object(main_module, "PROFILES_DIR", profiles):
                rc = main_module.main(["duplicate-profile", "work", "work2"])
                self.assertEqual(rc, 0)
                rc = main_module.main(["duplicate-profile", "work", "work2"])
                self.assertEqual(rc, 1)
                rc = main_module.main(["duplicate-profile", "ghost", "x"])
                self.assertEqual(rc, 1)
            self.assertEqual(list_profiles(profiles), ["work", "work2"])


if __name__ == "__main__":
    unittest.main()
