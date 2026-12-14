"""CLI companion tests: formatting, auth header, error paths (no network)."""
import importlib.util
import io
import json
import pathlib
import unittest
import urllib.error

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location(
    "xyz_rpc_cli", ROOT / "scripts" / "xyz_rpc_cli.py")
cli = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cli)

LIVE = {
    "ok": True, "active": True, "live": True, "quiet": False,
    "profile": {"username": "sunny", "display_name": "Sunny"},
    "activity": {"name": "Minecraft", "type": "playing",
                 "details": "Survival world", "state": "Solo",
                 "platform": "PlayStation 5"},
    "custom_status": {"message": "Building something cool", "emoji": ""},
}


class FakeResponse(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()


def fake_opener(payload, seen):
    def opener(req, timeout=None):
        seen["url"] = req.full_url
        seen["auth"] = req.get_header("Authorization")
        return FakeResponse(json.dumps(payload).encode())
    return opener


class FormatTests(unittest.TestCase):
    def test_live_format(self):
        out = cli.format_status(LIVE)
        self.assertIn("Sunny", out)
        self.assertIn("live on Discord", out)
        self.assertIn("Playing: Minecraft", out)
        self.assertIn("Building something cool", out)

    def test_quiet_and_idle(self):
        self.assertIn("quiet hours",
                      cli.format_status({**LIVE, "quiet": True, "live": False}))
        self.assertIn("not live",
                      cli.format_status({"profile": {}, "active": False}))

    def test_no_invented_activity(self):
        out = cli.format_status({"profile": {"display_name": "A"},
                                 "active": False, "activity": None})
        self.assertNotIn("Playing", out)


class FetchTests(unittest.TestCase):
    def test_fetch_sends_bearer_and_hits_status_route(self):
        seen = {}
        data = cli.fetch_status("https://zero0.in/", "xyz_test",
                                opener=fake_opener(LIVE, seen))
        self.assertEqual(seen["url"], "https://zero0.in/api/v1/status")
        self.assertEqual(seen["auth"], "Bearer xyz_test")
        self.assertEqual(data["activity"]["name"], "Minecraft")

    def test_main_missing_token(self):
        self.assertEqual(cli.main(["status", "--token", ""]), 2)

    def test_main_rejects_plain_http_base(self):
        self.assertEqual(
            cli.main(["status", "--token", "xyz_x",
                      "--base", "http://example.com"]), 2)

    def test_main_http_401(self):
        def opener(req, timeout=None):
            raise urllib.error.HTTPError(req.full_url, 401, "no", {}, None)
        self.assertEqual(
            cli.main(["status", "--token", "xyz_x"], opener=opener), 3)

    def test_main_ok_json(self):
        seen = {}
        rc = cli.main(["status", "--token", "xyz_x", "--json"],
                      opener=fake_opener(LIVE, seen))
        self.assertEqual(rc, 0)


if __name__ == "__main__":
    unittest.main()
