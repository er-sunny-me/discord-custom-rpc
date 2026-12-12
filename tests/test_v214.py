"""v2.14 tests: local profile save/delete (cloud parity from v2.13).

Local mode could always switch profiles but saving one meant hand-writing
JSON into profiles/. Now the dashboard saves the current setup under a
name and deletes profiles, with cloud's 1-40 char rule plus filename
safety.
"""

import json
import tempfile
import unittest
from pathlib import Path

from main import (ConfigError, DashboardContext, PresenceEngine, delete_profile,
                  handle_api, list_profiles, load_profile, save_profile,
                  validate_profile_name)

BASE = {"client_id": "123456789", "details": "Base", "state": "Idle"}


class TestProfileName(unittest.TestCase):
    def test_clean_names(self):
        self.assertEqual(validate_profile_name("  Work  "), "Work")
        self.assertEqual(validate_profile_name("Gaming Night"), "Gaming Night")
        self.assertEqual(validate_profile_name("work.json"), "work")
        self.assertEqual(validate_profile_name("x" * 40), "x" * 40)

    def test_rejected_names(self):
        for bad in ("", "   ", None, "x" * 41, ".hidden", "..", ".",
                    "../escape", "a/b", "a\\b", "a:b", 'a"b', "a<b>", "a|b",
                    "a?b", "a*b", "line\nbreak"):
            with self.assertRaises(ConfigError, msg=repr(bad)):
                validate_profile_name(bad)


class TestSaveDeleteProfile(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name) / "profiles"

    def tearDown(self):
        self.tmp.cleanup()

    def test_save_creates_dir_and_roundtrips(self):
        name, created = save_profile("Work", dict(BASE, details="Deep work"),
                                     self.dir)
        self.assertEqual((name, created), ("Work", True))
        self.assertEqual(list_profiles(self.dir), ["Work"])
        self.assertEqual(load_profile("Work", self.dir)["details"], "Deep work")

    def test_save_same_name_updates_in_place(self):
        save_profile("Work", dict(BASE, details="V1"), self.dir)
        name, created = save_profile("Work", dict(BASE, details="V2"), self.dir)
        self.assertEqual((name, created), ("Work", False))
        self.assertEqual(load_profile("Work", self.dir)["details"], "V2")
        self.assertEqual(list_profiles(self.dir), ["Work"])

    def test_invalid_config_writes_nothing(self):
        with self.assertRaises(ConfigError):
            save_profile("Broken", {"details": "no client id"}, self.dir)
        self.assertEqual(list_profiles(self.dir), [])

    def test_delete_existing_and_missing(self):
        save_profile("Chill", BASE, self.dir)
        self.assertEqual(delete_profile("Chill", self.dir), "Chill")
        self.assertEqual(list_profiles(self.dir), [])
        with self.assertRaises(ConfigError):
            delete_profile("Chill", self.dir)

    def test_traversal_cannot_escape_profiles_dir(self):
        outside = Path(self.tmp.name) / "secret.json"
        outside.write_text(json.dumps(BASE), encoding="utf-8")
        for bad in ("../secret", "..\\secret"):
            with self.assertRaises(ConfigError):
                delete_profile(bad, self.dir)
            with self.assertRaises(ConfigError):
                save_profile(bad, BASE, self.dir)
        self.assertTrue(outside.exists())


class _FakePresence:
    def __init__(self, client_id):
        self.client_id = client_id

    def connect(self):
        pass

    def update(self, **kwargs):
        pass

    def clear(self):
        pass

    def close(self):
        pass


class TestProfileApi(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name)
        self.config_path = root / "config.json"
        self.engine = PresenceEngine(dict(BASE),
                                     presence_factory=_FakePresence,
                                     clock=lambda: 1000.0)
        self.ctx = DashboardContext(self.engine, self.config_path,
                                    profiles_dir=root / "profiles")

    def tearDown(self):
        self.tmp.cleanup()

    def test_save_form_config_without_touching_live(self):
        form = dict(BASE, details="Unsaved form setup")
        code, data = handle_api("POST", "/api/profile/save",
                                {"name": "Gaming", "config": form}, self.ctx)
        self.assertEqual(code, 200)
        self.assertEqual((data["name"], data["created"]), ("Gaming", True))
        self.assertEqual(data["profiles"], ["Gaming"])
        # Live config and config.json are untouched by a profile save.
        self.assertEqual(self.engine.config["details"], "Base")
        self.assertFalse(self.config_path.exists())
        # ...and switching to it applies the saved setup.
        code, data = handle_api("POST", "/api/profile",
                                {"name": "Gaming"}, self.ctx)
        self.assertEqual(data["config"]["details"], "Unsaved form setup")

    def test_save_without_config_captures_running(self):
        code, data = handle_api("POST", "/api/profile/save",
                                {"name": "Current"}, self.ctx)
        self.assertEqual(code, 200)
        saved = load_profile("Current", self.ctx.profiles_dir)
        self.assertEqual(saved["details"], "Base")

    def test_save_bad_name_and_bad_config_400(self):
        code, data = handle_api("POST", "/api/profile/save",
                                {"name": "../evil", "config": BASE}, self.ctx)
        self.assertEqual(code, 400)
        code, data = handle_api("POST", "/api/profile/save",
                                {"name": "Ok", "config": {"details": "x"}},
                                self.ctx)
        self.assertEqual(code, 400)
        self.assertEqual(list_profiles(self.ctx.profiles_dir), [])

    def test_delete_via_api(self):
        handle_api("POST", "/api/profile/save",
                   {"name": "Temp", "config": BASE}, self.ctx)
        code, data = handle_api("POST", "/api/profile/delete",
                                {"name": "Temp"}, self.ctx)
        self.assertEqual((code, data["profiles"]), (200, []))
        code, _ = handle_api("POST", "/api/profile/delete",
                             {"name": "Temp"}, self.ctx)
        self.assertEqual(code, 400)


if __name__ == "__main__":
    unittest.main()
