"""Unit tests for config validation — no Discord needed.

Run: python -m unittest discover -s tests -v
"""

import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import ConfigError, build_activity, load_config, validate_config  # noqa: E402

VALID = {
    "client_id": "123456789012345678",
    "details": "Coding",
    "state": "Writing code",
    "large_image": "code",
    "large_text": "Editor",
    "buttons": [{"label": "GitHub", "url": "https://github.com/example"}],
    "start_timestamp": True,
}


class TestValidateConfig(unittest.TestCase):
    def test_valid_config_passes(self):
        self.assertEqual(validate_config(dict(VALID))["client_id"], "123456789012345678")

    def test_int_client_id_becomes_string(self):
        cfg = validate_config({"client_id": 123456789})
        self.assertEqual(cfg["client_id"], "123456789")

    def test_missing_client_id(self):
        with self.assertRaises(ConfigError):
            validate_config({"details": "hi"})

    def test_non_digit_client_id(self):
        with self.assertRaises(ConfigError):
            validate_config({"client_id": "YOUR_APPLICATION_ID_HERE"})

    def test_too_many_buttons(self):
        cfg = dict(VALID, buttons=[{"label": str(i), "url": "https://x.com"} for i in range(3)])
        with self.assertRaises(ConfigError):
            validate_config(cfg)

    def test_button_url_must_be_http(self):
        cfg = dict(VALID, buttons=[{"label": "x", "url": "ftp://example.com"}])
        with self.assertRaises(ConfigError):
            validate_config(cfg)

    def test_button_label_too_long(self):
        cfg = dict(VALID, buttons=[{"label": "x" * 33, "url": "https://x.com"}])
        with self.assertRaises(ConfigError):
            validate_config(cfg)

    def test_details_too_long(self):
        with self.assertRaises(ConfigError):
            validate_config(dict(VALID, details="x" * 129))

    def test_bad_start_timestamp_type(self):
        with self.assertRaises(ConfigError):
            validate_config(dict(VALID, start_timestamp="now"))

    def test_party_validation(self):
        validate_config(dict(VALID, party={"current": 1, "max": 4}))
        with self.assertRaises(ConfigError):
            validate_config(dict(VALID, party={"current": 5, "max": 4}))

    def test_non_object_config(self):
        with self.assertRaises(ConfigError):
            validate_config(["not", "a", "dict"])

    def test_unknown_key_typo_rejected_with_suggestion(self):
        # "detail" used to validate fine and silently drop the status line.
        with self.assertRaises(ConfigError) as ctx:
            validate_config(dict(VALID, detail="Coding"))
        self.assertIn('Unknown key "detail"', str(ctx.exception))
        self.assertIn('Did you mean "details"?', str(ctx.exception))

    def test_unknown_nested_keys_rejected(self):
        cases = [
            dict(VALID, buttons=[{"label": "x", "url": "https://x.com", "colour": "red"}]),
            dict(VALID, party={"current": 1, "maximum": 4}),
            dict(VALID, end_timestamp={"minutes": 30}),
            dict(VALID, rotator={"enabled": True, "interval": 30,
                                 "entries": [{"details": "A"}]}),
            dict(VALID, rotator={"enabled": True, "interval_seconds": 30,
                                 "entries": [{"detail": "A"}]}),
        ]
        for cfg in cases:
            with self.subTest(cfg=cfg), self.assertRaises(ConfigError):
                validate_config(cfg)

    def test_all_documented_keys_still_pass(self):
        validate_config({
            "client_id": "123", "activity_type": "playing", "platform": "PC",
            "details": "Coding", "state": "In the zone",
            "large_image": "logo", "large_text": "Logo",
            "small_image": "dot", "small_text": "Online",
            "buttons": [{"label": "GitHub", "url": "https://github.com"}],
            "party": {"current": 1, "max": 4}, "party_id": "p1",
            "join_secret": "j", "spectate_secret": "s", "match_secret": "m",
            "start_timestamp": True, "end_timestamp": {"minutes_from_now": 30},
            "rotator": {"enabled": True, "interval_seconds": 30,
                        "entries": [{"details": "Break", "state": "Back soon"}]},
        })


class TestBuildActivity(unittest.TestCase):
    def test_activity_fields(self):
        activity = build_activity(validate_config(dict(VALID)))
        self.assertEqual(activity["details"], "Coding")
        self.assertEqual(activity["buttons"][0]["label"], "GitHub")
        self.assertIsInstance(activity["start"], int)

    def test_epoch_timestamp_kept(self):
        activity = build_activity(validate_config(dict(VALID, start_timestamp=1700000000)))
        self.assertEqual(activity["start"], 1700000000)

    def test_no_timestamp_when_false(self):
        activity = build_activity(validate_config(dict(VALID, start_timestamp=False)))
        self.assertNotIn("start", activity)

    def test_party_size(self):
        activity = build_activity(validate_config(dict(VALID, party={"current": 2, "max": 5})))
        self.assertEqual(activity["party_size"], [2, 5])

    def test_empty_fields_omitted(self):
        activity = build_activity(validate_config({"client_id": "123"}))
        self.assertEqual(activity, {})


class TestLoadConfig(unittest.TestCase):
    def test_missing_file_friendly_error(self):
        with self.assertRaises(ConfigError):
            load_config(Path("does-not-exist.json"))

    def test_presets_are_valid_json_with_placeholder(self):
        presets = Path(__file__).parent.parent / "presets"
        for name in ("coding", "gaming", "music"):
            data = json.loads((presets / f"{name}.json").read_text())
            self.assertEqual(data["client_id"], "YOUR_APPLICATION_ID_HERE")
            # Everything except the placeholder ID must validate.
            data["client_id"] = "123456789012345678"
            validate_config(data)


if __name__ == "__main__":
    unittest.main()
