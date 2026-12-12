"""v2.18 tests: profile schedule (switch profiles by the clock).

Run: python -m unittest discover -s tests -v
"""

import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import (  # noqa: E402
    ConfigError, DashboardContext, PresenceEngine, due_schedule_entry,
    handle_api, load_profile, make_backup, parse_backup, save_config,
    save_profile, validate_config,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}
SCHEDULE = [{"time": "09:00", "profile": "work", "days": [1, 2, 3, 4, 5]},
            {"time": "18:00", "profile": "chill"}]


def at(day, hour, minute=0):
    # December 2026: 11=Fri, 12=Sat, 13=Sun, 14=Mon.
    return datetime(2026, 12, day, hour, minute).timestamp()


class FakePresence:
    def __init__(self, client_id):
        self.updates = []
        self.clears = 0

    def connect(self):
        pass

    def update(self, **kwargs):
        self.updates.append(kwargs)

    def clear(self):
        self.clears += 1

    def close(self):
        pass


class TestDueEntry(unittest.TestCase):
    def cfg(self):
        return dict(BASE, profile_schedule=json.loads(json.dumps(SCHEDULE)))

    def test_latest_boundary_wins(self):
        cfg = self.cfg()
        self.assertEqual(due_schedule_entry(cfg, at(14, 8, 59))[1], "chill")
        self.assertEqual(due_schedule_entry(cfg, at(14, 9, 0)),
                         ("2026-12-14 09:00 work", "work"))
        self.assertEqual(due_schedule_entry(cfg, at(14, 17, 59))[1], "work")
        self.assertEqual(due_schedule_entry(cfg, at(14, 18, 0))[1], "chill")

    def test_weekdays_only_skips_weekend(self):
        cfg = self.cfg()
        # Saturday 10:00: no work today, last boundary is Friday 18:00.
        self.assertEqual(due_schedule_entry(cfg, at(12, 10, 0)),
                         ("2026-12-11 18:00 chill", "chill"))
        # Sunday morning still resolves (lookback), Monday 09:00 fires.
        self.assertEqual(due_schedule_entry(cfg, at(13, 8, 0))[1], "chill")
        self.assertEqual(due_schedule_entry(cfg, at(14, 9, 1))[1], "work")

    def test_no_schedule_and_tie_last_wins(self):
        self.assertIsNone(due_schedule_entry(BASE, at(14, 10)))
        cfg = dict(BASE, profile_schedule=[
            {"time": "09:00", "profile": "first"},
            {"time": "09:00", "profile": "second"}])
        self.assertEqual(due_schedule_entry(cfg, at(14, 10))[1], "second")


class TestValidation(unittest.TestCase):
    def test_valid_and_normalised(self):
        cfg = validate_config(dict(BASE, profile_schedule=[
            {"time": " 09:00 ", "profile": " work ", "days": [5, 1, 1]}]))
        self.assertEqual(cfg["profile_schedule"],
                         [{"time": "09:00", "profile": "work", "days": [1, 5]}])

    def test_invalid_rejected(self):
        for bad in ([{"time": "9am", "profile": "work"}],
                    [{"time": "09:00", "profile": ""}],
                    [{"time": "09:00", "profile": "work", "days": []}],
                    [{"time": "09:00", "profile": "work", "days": [7]}],
                    [{"time": "09:00", "profile": "work", "dayz": [1]}],
                    [{"time": "09:00", "profile": "work"}] * 21,
                    "09:00 work"):
            with self.assertRaises(ConfigError, msg=repr(bad)):
                validate_config(dict(BASE, profile_schedule=bad))


class TestEngineSchedule(unittest.TestCase):
    def make(self, cfg, profiles):
        fakes, switches = [], []
        clock = {"now": at(14, 8, 0)}
        engine = PresenceEngine(
            cfg,
            presence_factory=lambda cid: fakes.append(FakePresence(cid)) or fakes[-1],
            clock=lambda: clock["now"],
            profile_loader=lambda name: profiles[name],
            on_schedule_switch=lambda c, n: switches.append(n))
        return engine, fakes, clock, switches

    def profiles(self):
        return {"work": dict(BASE, details="Working"),
                "chill": dict(BASE, details="Chilling")}

    def test_catch_up_switch_and_manual_sticks(self):
        cfg = dict(BASE, profile_schedule=json.loads(json.dumps(SCHEDULE)))
        engine, fakes, clock, switches = self.make(cfg, self.profiles())
        engine.start(background=False)
        clock["now"] = at(14, 10, 0)  # started after the 09:00 boundary
        engine.tick(at(14, 10, 0))
        self.assertEqual(engine.config["details"], "Working")
        self.assertEqual(engine.scheduled_profile, "work")
        self.assertEqual(switches, ["work"])
        # The schedule survives the switch it caused.
        self.assertEqual(engine.config["profile_schedule"], SCHEDULE)
        engine.tick(at(14, 10, 1))  # same boundary: no re-fire
        self.assertEqual(switches, ["work"])
        # Manual switch sticks until the next boundary...
        engine.apply_config(dict(BASE, details="Manual",
                                 profile_schedule=SCHEDULE))
        engine.tick(at(14, 12, 0))
        self.assertEqual(engine.config["details"], "Manual")
        # ...and 18:00 takes over again.
        clock["now"] = at(14, 18, 0)
        engine.tick(at(14, 18, 0))
        self.assertEqual(engine.config["details"], "Chilling")
        self.assertEqual(switches, ["work", "chill"])

    def test_edited_schedule_reevaluates(self):
        engine, fakes, clock, switches = self.make(
            dict(BASE), self.profiles())
        engine.start(background=False)
        engine.tick(at(14, 10, 0))
        self.assertEqual(engine.config["details"], "Base")
        engine.apply_config(dict(BASE, profile_schedule=SCHEDULE))
        engine.tick(at(14, 10, 1))
        self.assertEqual(engine.config["details"], "Working")

    def test_missing_profile_reported_once_status_stays(self):
        cfg = dict(BASE, profile_schedule=[{"time": "09:00", "profile": "ghost"}])
        engine, fakes, clock, switches = self.make(cfg, self.profiles())
        engine.start(background=False)
        clock["now"] = at(14, 10, 0)
        engine.tick(at(14, 10, 0))
        self.assertEqual(engine.config["details"], "Base")
        self.assertIn("ghost", engine.schedule_error)
        self.assertIn("ghost", engine.status()["last_error"])
        engine.tick(at(14, 10, 1))  # same boundary: stays, not re-fired
        self.assertIn("ghost", engine.schedule_error)

    def test_switch_inside_quiet_hours_lands_hidden(self):
        quiet = {"enabled": True, "start": "17:00", "end": "19:00"}
        cfg = dict(BASE, profile_schedule=SCHEDULE, quiet_hours=quiet)
        # Profiles are full snapshots, quiet hours included.
        profiles = {n: dict(c, quiet_hours=quiet)
                    for n, c in self.profiles().items()}
        engine, fakes, clock, switches = self.make(cfg, profiles)
        engine.start(background=False)
        clock["now"] = at(14, 17, 30)
        engine.tick(at(14, 17, 30))  # work profile, hidden by quiet hours
        self.assertTrue(engine.quiet)
        clock["now"] = at(14, 18, 30)  # chill boundary inside quiet hours
        engine.tick(at(14, 18, 30))
        self.assertEqual(engine.config["details"], "Chilling")
        self.assertTrue(engine.quiet)
        clock["now"] = at(14, 19, 0)  # returns wearing the new profile
        engine.tick(at(14, 19, 0))
        self.assertFalse(engine.quiet)
        self.assertIn("Chilling", str(fakes[0].updates[-1]))


class TestProfilesAndBackup(unittest.TestCase):
    def test_save_profile_strips_schedule(self):
        with tempfile.TemporaryDirectory() as tmp:
            profiles = Path(tmp)
            save_profile("work", dict(BASE, profile_schedule=SCHEDULE),
                         profiles)
            self.assertNotIn("profile_schedule",
                             load_profile("work", profiles))

    def test_manual_switch_via_api_preserves_schedule(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            profiles = root / "profiles"
            save_profile("work", dict(BASE, details="Working"), profiles)
            config_path = root / "config.json"
            cfg = dict(BASE, profile_schedule=SCHEDULE)
            save_config(config_path, cfg)
            engine = PresenceEngine(cfg)
            ctx = DashboardContext(engine, config_path, profiles_dir=profiles)
            code, data = handle_api("POST", "/api/profile",
                                    {"name": "work"}, ctx)
            self.assertEqual(code, 200)
            self.assertEqual(data["config"]["profile_schedule"], SCHEDULE)
            self.assertEqual(engine.config["profile_schedule"], SCHEDULE)

    def test_backup_round_trip_carries_schedule(self):
        cfg = dict(BASE, profile_schedule=json.loads(json.dumps(SCHEDULE)))
        backup, _warnings = make_backup(
            cfg, {"work": dict(BASE, details="Working")})
        self.assertEqual(backup["config"]["profile_schedule"], SCHEDULE)
        self.assertEqual(backup["profiles"]["work"]["profile_schedule"], [])
        config, profiles, _w = parse_backup(backup, BASE["client_id"])
        self.assertEqual(config["profile_schedule"], SCHEDULE)
        self.assertNotIn("profile_schedule", profiles["work"])


HARNESS = r"""
const els = {};
function makeEl(id) {
  return {id, value: "", checked: false, textContent: "", className: "",
    style: {}, innerHTML: "", children: [],
    appendChild(c) { this.children.push(c); },
    append(...cs) { this.children.push(...cs); },
    setAttribute() {}};
}
function el(id) { if (!els[id]) els[id] = makeEl(id); return els[id]; }
global.document = {
  getElementById: el,
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => makeEl(""),
};
global.fetch = async () => { throw new Error("offline in test"); };
"""

SCENARIOS = r"""
const out = {};
function reset() {
  for (const id of Object.keys(els)) { els[id].value = ""; els[id].checked = false; }
  el("activity_type").value = "playing";
  el("client_id").value = "123456789";
  el("rot_interval").value = "30";
  el("rot_entries").value = "[]";
  el("autostop_minutes").value = "0";
  el("countdown_minutes").value = "0";
}
// fill() -> collect() keeps the schedule, custom days included.
reset();
fill({client_id: "123456789", profile_schedule: [
  {time: "09:00", profile: "work", days: [1, 2, 3, 4, 5]},
  {time: "18:00", profile: "chill"},
  {time: "07:30", profile: "gym", days: [1, 3, 5]}]});
out.roundtrip = collect().profile_schedule;
// Clearing every row removes the field instead of saving an empty list.
schedRows = [];
out.cleared = "profile_schedule" in collect();
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node not available")
class TestDashboardScheduleEditor(unittest.TestCase):
    def test_fill_collect_roundtrip(self):
        from dashboard_ui import DASHBOARD_HTML
        script = re.search(r"<script>(.*)</script>", DASHBOARD_HTML, re.S).group(1)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "dash_test.js"
            path.write_text(HARNESS + script + SCENARIOS, encoding="utf-8")
            result = subprocess.run(["node", str(path)], capture_output=True,
                                    text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stderr)
        out = json.loads(result.stdout.strip().splitlines()[-1])
        self.assertEqual(out["roundtrip"], [
            {"time": "09:00", "profile": "work", "days": [1, 2, 3, 4, 5]},
            {"time": "18:00", "profile": "chill"},
            {"time": "07:30", "profile": "gym", "days": [1, 3, 5]}])
        self.assertFalse(out["cleared"])


if __name__ == "__main__":
    unittest.main()
