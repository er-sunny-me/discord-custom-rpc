"""v2.29 tests: multi status ("both") backup import into local mode.

Cloud mode can now show the game activity AND a custom status together
(two headless sessions). Local IPC carries exactly one activity, so a
"both" backup imports as the game activity only, with the dropped
custom status named in a warning — never silently, and the RPC
details/state are not overwritten by the custom message.

Run: python -m unittest discover -s tests -v
"""

import unittest

from main import parse_backup


def cloud_backup(config=None, profiles=None):
    return {"format": "discord-custom-rpc-backup", "version": 1,
            "exported_at": "2026-12-13T00:00:00Z",
            "config": config or {}, "profiles": profiles or {}}


class BothImportTests(unittest.TestCase):
    def test_both_imports_game_activity_and_warns_custom_dropped(self):
        config, _, warnings = parse_backup(cloud_backup({
            "name": "ELDEN RING", "mode": "both",
            "details": "Boss fight", "state": "Solo",
            "custom_status": {"message": "GG everyone",
                              "emoji_name": "🔥", "emoji_id": "",
                              "animated": False},
            "platform": "ps5",
        }), "123456789")
        self.assertEqual(config["details"], "Boss fight")
        self.assertEqual(config["state"], "Solo")
        self.assertEqual(config["platform"], "PlayStation")
        joined = " ".join(warnings)
        self.assertIn("multi status", joined)
        self.assertIn("GG everyone", joined)
        self.assertIn("dropped", joined)

    def test_both_profile_entry_warns_with_profile_name(self):
        _, profiles, warnings = parse_backup(cloud_backup(
            {"name": "Xyz RPC"},
            {"Gaming": {"name": "Minecraft", "mode": "both",
                        "details": "Survival",
                        "custom_status": {"message": "join me",
                                          "emoji_name": "",
                                          "emoji_id": "",
                                          "animated": False}}}),
            "123456789")
        self.assertEqual(profiles["Gaming"]["details"], "Survival")
        self.assertIn('Profile "Gaming": multi status', " ".join(warnings))


if __name__ == "__main__":
    unittest.main()
