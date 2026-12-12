"""v2.17 tests: local <-> cloud backup bridge.

Cloud mode exports one JSON backup in its own config schema; local mode
could neither produce that file (so moving a setup to cloud meant retyping
it) nor import one. Now the same backup file crosses both ways, converted
field-by-field, with anything lossy reported as a warning and secrets /
client_id never entering the file.
"""

import json
import tempfile
import time
import unittest
from pathlib import Path

import main as app
from main import (ConfigError, DashboardContext, PresenceEngine, apply_backup,
                  collect_backup, handle_api, load_config, main, make_backup,
                  parse_backup, validate_config)

LOCAL = {
    "client_id": "123456789",
    "activity_type": "listening",
    "platform": "Xbox",
    "details": "Lo-fi beats",
    "state": "Chilling",
    "large_image": "logo",
    "large_text": "My App",
    "buttons": [{"label": "GitHub", "url": "https://github.com/x"}],
    "party": {"current": 2, "max": 5},
    "start_timestamp": True,
    "autostop_minutes": 120,
    "quiet_hours": {"enabled": True, "start": "23:00", "end": "07:00",
                    "days": [1, 2, 3, 4, 5]},
    "place": {"city": "Delhi", "country": "India", "timezone": "Asia/Kolkata",
              "latitude": 28.61, "longitude": 77.21},
    "rotator": {"enabled": True, "interval_seconds": 30, "shuffle": True,
                "entries": [{"details": "One", "duration_seconds": 300},
                            {"activity_type": "watching", "details": "Two"}]},
}


def cloud_backup(config=None, profiles=None):
    return {"format": "discord-custom-rpc-backup", "version": 1,
            "exported_at": "2026-12-13T00:00:00Z",
            "config": config or {}, "profiles": profiles or {}}


class ExportTests(unittest.TestCase):
    def test_export_is_cloud_schema(self):
        backup, _ = make_backup(validate_config(dict(LOCAL)), {})
        cfg = backup["config"]
        self.assertEqual(backup["format"], "discord-custom-rpc-backup")
        self.assertEqual(cfg["type"], "listening")
        self.assertEqual(cfg["platform"], "xbox")
        self.assertEqual((cfg["party_current"], cfg["party_max"]), (2, 5))
        self.assertTrue(cfg["timer"])
        self.assertEqual(cfg["mode"], "rpc")
        self.assertEqual(cfg["quiet_hours"]["days"], [1, 2, 3, 4, 5])
        self.assertEqual(cfg["place"]["city"], "Delhi")
        # Rotator entries stay override-only; no defaults leak in.
        self.assertEqual(cfg["rotator"]["entries"][0],
                         {"details": "One", "duration_seconds": 300})
        self.assertTrue(cfg["rotator"]["shuffle"])

    def test_secrets_and_client_id_never_exported(self):
        cfg = validate_config({**LOCAL, "party_id": "p1",
                               "join_secret": "s3cret",
                               "spectate_secret": "s3cret2",
                               "match_secret": "s3cret3"})
        backup, warnings = make_backup(cfg, {"Work": cfg})
        blob = json.dumps(backup)
        for secret in ("s3cret", "123456789", "party_id", "join_secret"):
            self.assertNotIn(secret, blob)
        self.assertTrue(any("secrets" in w for w in warnings))

    def test_lossy_fields_warn(self):
        cfg = validate_config({**LOCAL, "platform": "My Custom Label",
                               "start_timestamp": 1700000000,
                               "end_timestamp": int(time.time()) + 3600,
                               "rotator": {"enabled": True,
                                           "interval_seconds": 5,
                                           "entries": [{"details": "x",
                                                        "duration_seconds": 5}]}})
        backup, warnings = make_backup(cfg, {})
        self.assertEqual(backup["config"]["platform"], "desktop")
        self.assertTrue(backup["config"]["timer"])
        self.assertIn(backup["config"]["countdown_minutes"], (59, 60, 61))
        self.assertEqual(backup["config"]["rotator"]["interval_seconds"], 15)
        self.assertEqual(
            backup["config"]["rotator"]["entries"][0]["duration_seconds"], 15)
        joined = " ".join(warnings)
        for word in ("platform", "restarts", "countdown", "interval"):
            self.assertIn(word, joined)

    def test_past_countdown_dropped_with_warning(self):
        cfg = validate_config({**LOCAL, "end_timestamp": 1700000000})
        backup, warnings = make_backup(cfg, {})
        self.assertEqual(backup["config"]["countdown_minutes"], 0)
        self.assertTrue(any("already past" in w for w in warnings))

    def test_too_many_profiles_or_entries_refused(self):
        cfg = validate_config(dict(LOCAL))
        with self.assertRaises(ConfigError):
            make_backup(cfg, {f"P{i}": cfg for i in range(21)})
        big = validate_config({**LOCAL, "rotator": {
            "enabled": True, "interval_seconds": 30,
            "entries": [{"details": str(i)} for i in range(21)]}})
        with self.assertRaises(ConfigError):
            make_backup(big, {})


class ImportTests(unittest.TestCase):
    def test_round_trip_preserves_setup(self):
        backup, _ = make_backup(validate_config(dict(LOCAL)),
                                {"Work": validate_config(dict(LOCAL))})
        config, profiles, _ = parse_backup(backup, "999888777")
        self.assertEqual(config["client_id"], "999888777")  # kept, not carried
        self.assertEqual(config["activity_type"], "listening")
        self.assertEqual(config["platform"], "Xbox")
        self.assertEqual(config["party"], {"current": 2, "max": 5})
        self.assertTrue(config["start_timestamp"])
        self.assertEqual(config["quiet_hours"]["days"], [1, 2, 3, 4, 5])
        self.assertEqual(config["place"]["latitude"], 28.61)
        self.assertEqual(config["rotator"]["entries"][1]["activity_type"],
                         "watching")
        self.assertIn("Work", profiles)

    def test_cloud_custom_status_and_name_warn(self):
        config, _, warnings = parse_backup(cloud_backup({
            "name": "My Cool App", "mode": "custom",
            "custom_status": {"message": "busy coding",
                              "emoji_name": "fire", "emoji_id": "",
                              "animated": False},
            "platform": "ps5", "timer": True, "countdown_minutes": 45,
            "party_current": 1, "party_max": 4,
            "large_image": "https://example.com/" + "x" * 200,
            "token": "must-be-dropped",
        }), "123456789")
        self.assertEqual(config["details"], "busy coding")
        self.assertEqual(config["platform"], "PlayStation")
        self.assertEqual(config["end_timestamp"], {"minutes_from_now": 45})
        self.assertEqual(config["party"], {"current": 1, "max": 4})
        self.assertNotIn("token", json.dumps(config))
        joined = " ".join(warnings)
        for word in ("My Cool App", "custom status", "image URL"):
            self.assertIn(word, joined)

    def test_bad_backup_refused_all_or_nothing(self):
        for bad in ({"format": "nope", "version": 1, "config": {}},
                    cloud_backup({"type": "dancing"}),
                    cloud_backup({}, {"Bad/Name": {}}),
                    cloud_backup({}, {f"P{i}": {} for i in range(21)}),
                    cloud_backup({}, {"Work": {"type": "dancing"}})):
            with self.assertRaises(ConfigError, msg=str(bad)[:80]):
                parse_backup(bad, "123456789")

    def test_apply_backup_replaces_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            profiles = root / "profiles"
            profiles.mkdir()
            (profiles / "Old.json").write_text(json.dumps(
                {"client_id": "123456789", "details": "old"}))
            backup, _ = make_backup(validate_config(dict(LOCAL)),
                                    {"Work": validate_config(dict(LOCAL))})
            config, _ = apply_backup(backup, "123456789",
                                     root / "config.json", profiles)
            self.assertEqual(load_config(root / "config.json")["details"],
                             "Lo-fi beats")
            self.assertEqual(sorted(p.name for p in profiles.glob("*.json")),
                             ["Work.json"])
            self.assertEqual(config["client_id"], "123456789")

    def test_collect_backup_reads_profile_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp)
            (profiles / "Work.json").write_text(json.dumps(LOCAL))
            backup, _ = collect_backup(validate_config(dict(LOCAL)), profiles)
            self.assertIn("Work", backup["profiles"])
            (profiles / "Broken.json").write_text('{"details": "no id"}')
            with self.assertRaises(ConfigError):
                collect_backup(validate_config(dict(LOCAL)), profiles)


class ApiAndCliTests(unittest.TestCase):
    def make_ctx(self, root):
        engine = PresenceEngine(validate_config(dict(LOCAL)))
        return DashboardContext(engine, root / "config.json",
                                profiles_dir=root / "profiles",
                                presets_dir=root / "presets")

    def test_api_export_then_import(self):
        with tempfile.TemporaryDirectory() as tmp:
            ctx = self.make_ctx(Path(tmp))
            code, data = handle_api("GET", "/api/backup", None, ctx)
            self.assertEqual(code, 200)
            self.assertEqual(data["backup"]["config"]["type"], "listening")
            data["backup"]["config"]["details"] = "Imported line"
            code, out = handle_api("POST", "/api/backup/import",
                                   {"backup": data["backup"]}, ctx)
            self.assertEqual(code, 200)
            self.assertEqual(out["config"]["details"], "Imported line")
            self.assertEqual(ctx.engine.config["details"], "Imported line")
            code, out = handle_api("POST", "/api/backup/import",
                                   {"backup": {"format": "x"}}, ctx)
            self.assertEqual(code, 400)

    def test_cli_export_import(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            old_profiles = app.PROFILES_DIR
            app.PROFILES_DIR = root / "profiles"  # never touch the repo's
            self.addCleanup(setattr, app, "PROFILES_DIR", old_profiles)
            (root / "config.json").write_text(json.dumps(LOCAL))
            out = root / "backup.json"
            self.assertEqual(main(["export-backup", "--config",
                                   str(root / "config.json"),
                                   "--output", str(out)]), 0)
            self.assertEqual(json.loads(out.read_text())["format"],
                             "discord-custom-rpc-backup")
            # Import into a fresh config keeps that config's client_id.
            fresh = root / "fresh.json"
            fresh.write_text(json.dumps({"client_id": "555444333"}))
            self.assertEqual(main(["import-backup", str(out),
                                   "--config", str(fresh)]), 0)
            imported = load_config(fresh)
            self.assertEqual(imported["client_id"], "555444333")
            self.assertEqual(imported["details"], "Lo-fi beats")
            self.assertEqual(main(["import-backup", str(root / "nope.json"),
                                   "--config", str(fresh)]), 1)


if __name__ == "__main__":
    unittest.main()
