"""v2 tests: rotator, placeholders, activity types, engine, dashboard API.

No Discord and no sockets needed — fake presence + fake clock.
Run: python -m unittest discover -s tests -v
"""

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import (  # noqa: E402
    VERSION, ConfigError, DashboardContext, PresenceEngine, Rotator,
    build_activity, dashboard_request_error,
    format_elapsed, handle_api, list_presets, list_profiles, load_preset,
    load_profile, merge_entry, render_placeholders, validate_config,
    with_platform,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}


class FakePresence:
    def __init__(self, client_id):
        self.client_id = client_id
        self.updates = []
        self.connected = False
        self.cleared = False

    def connect(self):
        self.connected = True

    def update(self, **kwargs):
        self.updates.append(kwargs)

    def clear(self):
        self.cleared = True

    def close(self):
        self.connected = False


class TestActivityTypes(unittest.TestCase):
    def test_all_types_validate(self):
        for t in ("playing", "listening", "watching", "competing"):
            validate_config(dict(BASE, activity_type=t))
        validate_config(dict(BASE, activity_type="streaming",
                             stream_url="https://twitch.tv/x"))

    def test_bad_type_rejected(self):
        with self.assertRaises(ConfigError):
            validate_config(dict(BASE, activity_type="sleeping"))

    def test_streaming_needs_url(self):
        with self.assertRaises(ConfigError):
            validate_config(dict(BASE, activity_type="streaming"))

    def test_type_and_url_in_activity(self):
        cfg = validate_config(dict(BASE, activity_type="streaming",
                                   stream_url="https://twitch.tv/x"))
        act = build_activity(cfg, now=1000, session_start=1000)
        self.assertEqual(act["url"], "https://twitch.tv/x")
        code = act["activity_type"]
        self.assertEqual(getattr(code, "value", code), 1)

    def test_playing_omits_type_for_v1_compat(self):
        act = build_activity(validate_config(dict(BASE)), now=1, session_start=1)
        self.assertNotIn("activity_type", act)

    def test_secrets_and_party_id_pass_through(self):
        cfg = validate_config(dict(BASE, party_id="p1", join_secret="j",
                                   spectate_secret="s", match_secret="m"))
        act = build_activity(cfg, now=1, session_start=1)
        self.assertEqual((act["party_id"], act["join"], act["spectate"], act["match"]),
                         ("p1", "j", "s", "m"))


class TestPlaceholdersAndPlatform(unittest.TestCase):
    def test_elapsed_format(self):
        self.assertEqual(format_elapsed(65), "1:05")
        self.assertEqual(format_elapsed(3661), "1:01:01")

    def test_placeholders_render(self):
        out = render_placeholders("{day} {date} {time} {elapsed}",
                                  now=1700000000, session_start=1700000000 - 125)
        self.assertIn("2023-11-14", out)
        self.assertTrue(out.endswith("2:05"))

    def test_placeholders_in_activity(self):
        cfg = validate_config(dict(BASE, details="Up {elapsed}", state="at {time}"))
        act = build_activity(cfg, now=2000, session_start=1940)
        self.assertEqual(act["details"], "Up 1:00")

    def test_rendered_text_capped_at_discord_limit(self):
        # Valid 128-char config whose placeholders expand past 128 rendered:
        # "{date}" (6) -> "2023-11-14" (10). Discord rejects over-long
        # updates, so build_activity must cap after rendering.
        cfg = validate_config(dict(BASE, details="{date} " * 18,
                                   state="{day} " * 21,
                                   large_text="{date} " * 18))
        act = build_activity(cfg, now=1700000000, session_start=1700000000)
        for field in ("details", "state", "large_text"):
            self.assertLessEqual(len(act[field]), 128, field)

    def test_platform_label(self):
        self.assertEqual(with_platform("In a match", "Xbox"), "In a match · Xbox")
        self.assertEqual(with_platform("On Xbox now", "Xbox"), "On Xbox now")
        self.assertEqual(with_platform(None, "PC"), "PC")
        cfg = validate_config(dict(BASE, platform="PlayStation"))
        self.assertTrue(build_activity(cfg, now=1, session_start=1)["details"]
                        .endswith("· PlayStation"))


class TestCountdown(unittest.TestCase):
    def test_minutes_from_now(self):
        cfg = validate_config(dict(BASE, end_timestamp={"minutes_from_now": 30}))
        act = build_activity(cfg, now=5000, session_start=1000)
        self.assertEqual(act["end"], 1000 + 1800)  # anchored to session start

    def test_epoch_end(self):
        cfg = validate_config(dict(BASE, end_timestamp=1700000000))
        self.assertEqual(build_activity(cfg, now=1, session_start=1)["end"], 1700000000)

    def test_bad_end_rejected(self):
        for bad in ({"minutes_from_now": -5}, "soon", 0):
            with self.assertRaises(ConfigError):
                validate_config(dict(BASE, end_timestamp=bad))


class TestRotator(unittest.TestCase):
    CFG = dict(BASE, rotator={"enabled": True, "interval_seconds": 30, "entries": [
        {"details": "One"}, {"details": "Two", "state": "Second"},
        {"activity_type": "listening", "details": "Three"}]})

    def test_cycles_in_order_and_wraps(self):
        rot = Rotator(validate_config(json.loads(json.dumps(self.CFG))))
        got = [rot.config_at(self.CFG, t)["details"] for t in (0, 29, 30, 61, 90, 200)]
        self.assertEqual(got, ["One", "One", "Two", "Three", "One", "One"])

    def test_entry_overrides_base_but_keeps_rest(self):
        merged = merge_entry(self.CFG, {"details": "Two"})
        self.assertEqual(merged["state"], "Idle")
        self.assertNotIn("rotator", merged)

    def test_disabled_rotator_uses_base(self):
        cfg = dict(BASE, rotator={"enabled": False, "entries": [{"details": "X"}]})
        self.assertEqual(Rotator(cfg).config_at(cfg, 999)["details"], "Base")

    def test_validation(self):
        with self.assertRaises(ConfigError):  # interval too fast
            validate_config(dict(BASE, rotator={"enabled": True, "interval_seconds": 2,
                                                "entries": [{"details": "x"}]}))
        with self.assertRaises(ConfigError):  # enabled but empty
            validate_config(dict(BASE, rotator={"enabled": True, "entries": []}))
        with self.assertRaises(ConfigError):  # entry may not hijack client_id
            validate_config(dict(BASE, rotator={"enabled": True, "entries": [
                {"client_id": "999"}]}))
        with self.assertRaises(ConfigError):  # invalid merged entry
            validate_config(dict(BASE, rotator={"enabled": True, "entries": [
                {"activity_type": "streaming"}]}))


class TestEngine(unittest.TestCase):
    def make(self, cfg):
        fakes = []
        clock = {"now": 1000.0}
        engine = PresenceEngine(
            cfg,
            presence_factory=lambda cid: fakes.append(FakePresence(cid)) or fakes[-1],
            clock=lambda: clock["now"])
        return engine, fakes, clock

    def test_connect_and_send_once_until_changed(self):
        engine, fakes, clock = self.make(dict(BASE, details="Up {elapsed}"))
        engine.start(background=False)
        engine.tick(1000)
        engine.tick(1000)  # same rendered activity -> no resend
        self.assertEqual(len(fakes[0].updates), 1)
        engine.tick(1061)  # placeholder changed -> resend
        self.assertEqual(len(fakes[0].updates), 2)
        self.assertEqual(fakes[0].updates[-1]["details"], "Up 1:01")

    def test_rotator_switches_activity(self):
        engine, fakes, _ = self.make(TestRotator.CFG)
        engine.start(background=False)
        engine.tick(1000)
        engine.tick(1031)
        self.assertEqual([u["details"] for u in fakes[0].updates], ["One", "Two"])

    def test_apply_config_and_stop(self):
        engine, fakes, _ = self.make(dict(BASE))
        engine.start(background=False)
        engine.tick(1000)
        engine.apply_config(dict(BASE, details="New"))
        engine.tick(1001)
        self.assertEqual(fakes[0].updates[-1]["details"], "New")
        engine.stop()
        self.assertTrue(fakes[0].cleared)
        self.assertFalse(engine.status()["running"])

    def test_reconnect_after_failure(self):
        attempts = {"n": 0}

        def flaky(cid):
            attempts["n"] += 1
            fake = FakePresence(cid)
            if attempts["n"] == 1:
                def boom():
                    raise ConnectionError("no discord")
                fake.connect = boom
            return fake

        engine = PresenceEngine(dict(BASE), presence_factory=flaky, clock=lambda: 0.0)
        engine.start(background=False)
        engine.tick(0)
        self.assertFalse(engine.connected)
        engine.tick(100)  # past retry delay
        self.assertTrue(engine.connected)


class TestProfilesPresets(unittest.TestCase):
    def test_bundled_presets(self):
        names = list_presets()
        for expected in ("minecraft", "valorant", "gta-v", "coding", "music",
                         "studying", "streaming", "anime", "gaming"):
            self.assertIn(expected, names)
        for name in names:  # valid apart from placeholder ID
            data = load_preset(name)
            data["client_id"] = "123456789012345678"
            validate_config(data)

    def test_profiles_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            (d / "focus.json").write_text(json.dumps(BASE))
            self.assertEqual(list_profiles(d), ["focus"])
            self.assertEqual(load_profile("focus", d)["details"], "Base")
            # Path traversal is stripped to the bare name, staying inside profiles/.
            self.assertEqual(load_profile("../focus", d)["details"], "Base")
            with self.assertRaises(ConfigError):
                load_profile("../../etc/passwd", d)


class TestDashboardApi(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.config_path = Path(self.tmp.name) / "config.json"
        self.engine = PresenceEngine(dict(BASE),
                                     presence_factory=lambda cid: FakePresence(cid),
                                     clock=lambda: 1000.0)
        self.ctx = DashboardContext(self.engine, self.config_path)

    def tearDown(self):
        self.tmp.cleanup()

    def test_status_and_config(self):
        code, data = handle_api("GET", "/api/status", None, self.ctx)
        self.assertEqual(code, 200)
        self.assertEqual(data["version"], VERSION)
        code, data = handle_api("GET", "/api/config", None, self.ctx)
        self.assertEqual(data["config"]["details"], "Base")

    def test_save_config_persists_and_applies(self):
        new = dict(BASE, details="From dashboard")
        code, _ = handle_api("POST", "/api/config", {"config": new}, self.ctx)
        self.assertEqual(code, 200)
        self.assertEqual(json.loads(self.config_path.read_text())["details"],
                         "From dashboard")
        self.assertEqual(self.engine.config["details"], "From dashboard")

    def test_invalid_config_400(self):
        code, data = handle_api("POST", "/api/config",
                                {"config": {"details": "x"}}, self.ctx)
        self.assertEqual(code, 400)
        self.assertIn("client_id", data["error"])

    def test_start_stop_and_preset_keeps_client_id(self):
        code, data = handle_api("POST", "/api/start", {}, self.ctx)
        self.assertTrue(data["status"]["running"])
        code, data = handle_api("POST", "/api/preset", {"name": "minecraft"}, self.ctx)
        self.assertEqual(code, 200)
        self.assertEqual(data["config"]["client_id"], BASE["client_id"])
        self.assertIn("Surviving", data["config"]["details"])
        code, data = handle_api("POST", "/api/stop", {}, self.ctx)
        self.assertFalse(data["status"]["running"])

    def test_unknown_endpoint_404(self):
        code, _ = handle_api("GET", "/api/nope", None, self.ctx)
        self.assertEqual(code, 404)


class TestDashboardRequestGuard(unittest.TestCase):
    """Localhost bind is not enough: CSRF + DNS-rebinding guard."""

    def test_local_get_allowed(self):
        for host in ("127.0.0.1:8767", "localhost:8767", "[::1]:8767", "localhost"):
            self.assertIsNone(dashboard_request_error("GET", {"Host": host}), host)

    def test_foreign_host_rejected(self):  # DNS rebinding / LAN access
        for host in ("evil.example", "evil.example:8767", "192.168.1.5:8767",
                     "127.0.0.1.evil.example", ""):
            self.assertIsNotNone(dashboard_request_error("GET", {"Host": host}), host)

    def test_same_origin_json_post_allowed(self):
        headers = {"Host": "127.0.0.1:8767", "Content-Type": "application/json",
                   "Origin": "http://127.0.0.1:8767"}
        self.assertIsNone(dashboard_request_error("POST", headers))

    def test_cross_site_post_rejected(self):  # blind CSRF form/fetch
        base = {"Host": "127.0.0.1:8767"}
        self.assertIsNotNone(dashboard_request_error(
            "POST", {**base, "Content-Type": "text/plain",
                     "Origin": "https://evil.example"}))
        self.assertIsNotNone(dashboard_request_error(
            "POST", {**base, "Content-Type": "application/json",
                     "Origin": "https://evil.example"}))
        self.assertIsNotNone(dashboard_request_error(
            "POST", {**base, "Content-Type": "application/x-www-form-urlencoded"}))

    def test_script_post_without_origin_allowed(self):  # curl / local tooling
        headers = {"Host": "localhost:8767",
                   "Content-Type": "application/json; charset=utf-8"}
        self.assertIsNone(dashboard_request_error("POST", headers))


if __name__ == "__main__":
    unittest.main()
