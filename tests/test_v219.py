"""v2.19 tests: profile rename (local + schedule references follow).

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
    ConfigError, DashboardContext, PresenceEngine, handle_api,
    list_profiles, load_config, load_profile, rename_profile,
    renamed_boundary_key, renamed_schedule, save_config, save_profile,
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


class TestRenameProfile(unittest.TestCase):
    def test_rename_moves_file_and_keeps_content(self):
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp)
            save_profile("work", dict(BASE, details="Working"), profiles)
            self.assertEqual(rename_profile("work", "job", profiles),
                             ("work", "job"))
            self.assertEqual(list_profiles(profiles), ["job"])
            self.assertEqual(load_profile("job", profiles)["details"],
                             "Working")

    def test_rename_refuses_missing_existing_same_and_invalid(self):
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp)
            save_profile("work", dict(BASE), profiles)
            save_profile("chill", dict(BASE), profiles)
            for old, new in [("ghost", "job"), ("work", "chill"),
                             ("work", "work"), ("work", "a/b"),
                             ("work", "x" * 41), ("work", "")]:
                with self.assertRaises(ConfigError, msg=f"{old}->{new}"):
                    rename_profile(old, new, profiles)
            # Nothing moved or was overwritten.
            self.assertEqual(list_profiles(profiles), ["chill", "work"])

    def test_case_only_rename(self):
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp)
            save_profile("Work", dict(BASE, details="Working"), profiles)
            self.assertEqual(rename_profile("Work", "work", profiles),
                             ("Work", "work"))
            self.assertEqual(list_profiles(profiles), ["work"])
            self.assertEqual(load_profile("work", profiles)["details"],
                             "Working")


class TestRenamedSchedule(unittest.TestCase):
    def test_references_follow_and_input_untouched(self):
        schedule = json.loads(json.dumps(SCHEDULE))
        renamed, refs = renamed_schedule(schedule, "work", "job")
        self.assertEqual(refs, 2)
        self.assertEqual([e["profile"] for e in renamed],
                         ["job", "job", "chill"])
        self.assertEqual(schedule, SCHEDULE)  # pure

    def test_no_references(self):
        renamed, refs = renamed_schedule(SCHEDULE, "ghost", "job")
        self.assertEqual(refs, 0)
        self.assertEqual(renamed, SCHEDULE)
        self.assertEqual(renamed_schedule(None, "a", "b"), ([], 0))

    def test_boundary_key(self):
        self.assertEqual(
            renamed_boundary_key("2026-12-14 09:00 work", "work", "job"),
            "2026-12-14 09:00 job")
        # A profile name that is a suffix of another must not match.
        self.assertEqual(
            renamed_boundary_key("2026-12-14 09:00 teamwork", "work", "job"),
            "2026-12-14 09:00 teamwork")
        self.assertIsNone(renamed_boundary_key(None, "work", "job"))


class TestEngineRename(unittest.TestCase):
    def test_rename_keeps_manual_switch_sticking(self):
        profiles = {"work": dict(BASE, details="Working"),
                    "job": dict(BASE, details="Working"),
                    "chill": dict(BASE, details="Chilling")}
        clock = {"now": at(14, 10, 0)}
        engine = PresenceEngine(
            dict(BASE, profile_schedule=json.loads(json.dumps(SCHEDULE))),
            presence_factory=FakePresence, clock=lambda: clock["now"],
            profile_loader=lambda name: json.loads(json.dumps(profiles[name])))
        engine.start(background=False)
        engine.tick(at(14, 10, 0))  # catch up: work boundary fired
        self.assertEqual(engine.config["details"], "Working")
        # Manual switch, then rename the scheduled profile: the same
        # boundary must NOT re-fire under its new name.
        engine.apply_config(dict(BASE, details="Manual",
                                 profile_schedule=SCHEDULE))
        refs = engine.note_profile_renamed("work", "job")
        self.assertEqual(refs, 2)
        self.assertEqual(engine.scheduled_profile, "job")
        engine.tick(at(14, 12, 0))
        self.assertEqual(engine.config["details"], "Manual")
        # The next boundary switches to the renamed profile.
        clock["now"] = at(14, 13, 0)
        engine.tick(at(14, 13, 0))
        self.assertEqual(engine.config["details"], "Working")
        self.assertEqual(engine.scheduled_profile, "job")


class TestRenameApiAndCli(unittest.TestCase):
    def test_api_rename_updates_schedule_on_disk(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            profiles = root / "profiles"
            save_profile("work", dict(BASE, details="Working"), profiles)
            config_path = root / "config.json"
            cfg = dict(BASE, profile_schedule=json.loads(json.dumps(SCHEDULE)))
            save_config(config_path, cfg)
            engine = PresenceEngine(cfg)
            ctx = DashboardContext(engine, config_path, profiles_dir=profiles)
            code, data = handle_api("POST", "/api/profile/rename",
                                    {"name": "work", "new_name": "job"}, ctx)
            self.assertEqual(code, 200)
            self.assertEqual(data["schedule_refs"], 2)
            self.assertEqual(data["profiles"], ["job"])
            on_disk = load_config(config_path)["profile_schedule"]
            self.assertEqual([e["profile"] for e in on_disk],
                             ["job", "job", "chill"])
            code, data = handle_api("POST", "/api/profile/rename",
                                    {"name": "ghost", "new_name": "x"}, ctx)
            self.assertEqual(code, 400)
            self.assertIn("not found", data["error"])

    def test_cli_rename_profile(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            profiles = root / "profiles"
            save_profile("work", dict(BASE, details="Working"), profiles)
            config_path = root / "config.json"
            save_config(config_path,
                        dict(BASE, profile_schedule=json.loads(
                            json.dumps(SCHEDULE))))
            with mock.patch.object(main_module, "PROFILES_DIR", profiles):
                rc = main_module.main(["rename-profile", "work", "job",
                                       "--config", str(config_path)])
                self.assertEqual(rc, 0)
                rc = main_module.main(["rename-profile", "ghost", "x",
                                       "--config", str(config_path)])
                self.assertEqual(rc, 1)
            self.assertEqual(list_profiles(profiles), ["job"])
            on_disk = load_config(config_path)["profile_schedule"]
            self.assertEqual([e["profile"] for e in on_disk],
                             ["job", "job", "chill"])


if __name__ == "__main__":
    unittest.main()
