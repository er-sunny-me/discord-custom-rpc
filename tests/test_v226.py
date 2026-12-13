"""v2.26 tests: placeholder typo validation (local; cloud mirrors it).

Run: python -m unittest discover -s tests -v
"""

import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import ConfigError, validate_config  # noqa: E402

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}


def check(text, field="details"):
    return validate_config(dict(BASE, **{field: text}))


class TestPlaceholderValidation(unittest.TestCase):
    def test_valid_placeholders_pass(self):
        for text in ("{time} {date} {day} {greeting}", "{elapsed} {uptime} {session}",
                     "{weather} {temp} in {city}, {country}",
                     "{countdown:2027-01-01}", "{countup:2026-01-01}",
                     "{age:2004-04-04}", "{random:a,b,c}", "{random:only}",
                     "plain text, no braces"):
            check(text)

    def test_unrelated_braces_stay_literal(self):
        # A status that means its braces keeps working.
        for text in ("{hello} world", "writing {code}", "{song}"):
            check(text)

    def test_near_miss_suggests_known_name(self):
        for text, hint in (("{tim}", "{time}"), ("{greet}", "{greeting}"),
                           ("{elapsed_time}", "{elapsed}")):
            with self.assertRaises(ConfigError) as ctx:
                check(text)
            self.assertIn(f"did you mean {hint}", str(ctx.exception))

    def test_case_and_spaces_do_not_expand(self):
        for text in ("{Time}", "{ time }", "{random :a,b}", "{Countdown:2027-01-01}"):
            with self.assertRaises(ConfigError, msg=text):
                check(text)

    def test_simple_placeholder_takes_no_argument(self):
        with self.assertRaises(ConfigError) as ctx:
            check("{time:HH:mm}")
        self.assertIn("takes no argument", str(ctx.exception))

    def test_arg_placeholder_needs_its_argument(self):
        for text in ("{countdown}", "{countup}", "{age}", "{random}"):
            with self.assertRaises(ConfigError, msg=text):
                check(text)

    def test_bad_dates_refused(self):
        # 2027-02-30 used to render empty locally (and roll over to
        # March 2 in cloud's Date.parse) instead of being refused.
        for text in ("{countdown:2027-02-30}", "{countdown:2027/01/01}",
                     "{countdown: 2027-01-01}", "{age:tomorrow}"):
            with self.assertRaises(ConfigError, msg=text):
                check(text)

    def test_empty_random_refused(self):
        for text in ("{random:}", "{random: , }"):
            with self.assertRaises(ConfigError, msg=text):
                check(text)

    def test_every_rendered_field_is_checked(self):
        for field in ("details", "state", "large_text", "small_text", "platform"):
            with self.assertRaises(ConfigError, msg=field):
                check("{tim}", field)

    def test_rotator_entry_typo_names_the_entry(self):
        cfg = dict(BASE, rotator={"enabled": True, "interval_seconds": 30,
                                  "entries": [{"details": "ok"},
                                              {"state": "{tim}"}]})
        with self.assertRaises(ConfigError) as ctx:
            validate_config(cfg)
        self.assertIn("Rotator entry 2", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
