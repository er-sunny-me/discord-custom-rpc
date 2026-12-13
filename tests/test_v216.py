"""v2.16 tests: party + countdown editors in the local dashboard.

Cloud mode always had party size and a countdown timer in its dashboard;
local mode only had them as hand-edited config.json fields. Worse, saving
from the local dashboard silently destroyed an epoch start_timestamp
(the checkbox only recognised `true`, so collect() wrote `false`).
The dashboard JS is exercised for real under node with a DOM stub.
"""

import json
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from dashboard_ui import DASHBOARD_HTML
from main import DashboardContext, PresenceEngine, handle_api

BASE = {"client_id": "123456789", "details": "Base", "state": "Idle"}

HARNESS = r"""
const els = {};
function el(id) {
  if (!els[id]) els[id] = {id, value: "", checked: false, textContent: "",
    className: "", style: {}, innerHTML: "",
    appendChild() {}, };
  return els[id];
}
global.document = {
  getElementById: el,
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => ({style: {}, appendChild() {}, append() {}}),
};
global.fetch = async () => { throw new Error("offline in test"); };
"""

SCENARIOS = r"""
const out = {};
function reset(fields) {
  for (const id of Object.keys(els)) { els[id].value = ""; els[id].checked = false; }
  el("activity_type").value = "playing";
  el("client_id").value = "123456789";
  el("rot_interval").value = "30";
  el("rot_entries").value = "[]";
  el("autostop_minutes").value = "0";
  el("countdown_minutes").value = "0";
  Object.assign(els, {});
  for (const [id, v] of Object.entries(fields || {})) {
    if (typeof v === "boolean") el(id).checked = v; else el(id).value = v;
  }
}
function attempt(fn) {
  try { return {ok: fn()}; } catch (e) { return {error: e.message}; }
}

// Epoch start_timestamp survives a dashboard save (the old bug wrote false).
cfg = {client_id: "123456789", start_timestamp: 1700000000};
reset({start_timestamp: true});
out.epoch_kept = attempt(() => collect().start_timestamp);
reset({start_timestamp: false});
out.epoch_unchecked = attempt(() => collect().start_timestamp);
cfg = {client_id: "123456789"};
reset({start_timestamp: true});
out.elapsed_true = attempt(() => collect().start_timestamp);

// Party: set, off, max-only, and invalid combinations.
cfg = {client_id: "123456789"};
reset({party_current: "2", party_max: "5"});
out.party = attempt(() => collect().party);
reset({});
out.party_off = attempt(() => "party" in collect());
reset({party_max: "4"});
out.party_max_only = attempt(() => collect().party);
reset({party_current: "6", party_max: "5"});
out.party_over = attempt(() => collect().party);
reset({party_current: "2"});
out.party_no_max = attempt(() => collect().party);

// Countdown: minutes become end_timestamp; a fixed epoch end is kept
// when the field is 0 instead of being silently dropped.
cfg = {client_id: "123456789"};
reset({countdown_minutes: "50"});
out.countdown = attempt(() => collect().end_timestamp);
cfg = {client_id: "123456789", end_timestamp: 1700003600};
reset({countdown_minutes: "0"});
out.epoch_end_kept = attempt(() => collect().end_timestamp);
cfg = {client_id: "123456789", end_timestamp: {minutes_from_now: 30}};
reset({countdown_minutes: "0"});
out.countdown_off = attempt(() => "end_timestamp" in collect());

// fill() puts party/countdown/epoch state into the form.
fill({client_id: "123456789", party: {current: 1, max: 4},
      end_timestamp: {minutes_from_now: 25}, start_timestamp: 1700000000});
out.fill = {cur: el("party_current").value, max: el("party_max").value,
            cd: el("countdown_minutes").value,
            elapsed: el("start_timestamp").checked};
fill({client_id: "123456789", end_timestamp: 1700003600});
out.fill_epoch_end = {cd: el("countdown_minutes").value,
                      hint: el("end_hint").textContent.length > 0};

console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node not available")
class TestDashboardPartyCountdown(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        script = re.search(r"<script>(.*)</script>", DASHBOARD_HTML, re.S).group(1)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "dash_test.js"
            path.write_text(HARNESS + script + SCENARIOS, encoding="utf-8")
            result = subprocess.run(["node", str(path)], capture_output=True,
                                    text=True, timeout=30)
        if result.returncode != 0:
            raise AssertionError(f"node harness failed:\n{result.stderr}")
        cls.out = json.loads(result.stdout.strip().splitlines()[-1])

    def test_epoch_start_timestamp_preserved(self):
        self.assertEqual(self.out["epoch_kept"], {"ok": 1700000000})
        self.assertEqual(self.out["epoch_unchecked"], {"ok": False})
        self.assertEqual(self.out["elapsed_true"], {"ok": True})

    def test_party_collect(self):
        self.assertEqual(self.out["party"], {"ok": {"current": 2, "max": 5}})
        self.assertEqual(self.out["party_off"], {"ok": False})
        self.assertEqual(self.out["party_max_only"],
                         {"ok": {"current": 0, "max": 4}})
        self.assertIn("error", self.out["party_over"])
        self.assertIn("error", self.out["party_no_max"])

    def test_countdown_collect(self):
        self.assertEqual(self.out["countdown"],
                         {"ok": {"minutes_from_now": 50}})
        self.assertEqual(self.out["epoch_end_kept"], {"ok": 1700003600})
        self.assertEqual(self.out["countdown_off"], {"ok": False})

    def test_fill_populates_form(self):
        self.assertEqual(self.out["fill"],
                         {"cur": "1", "max": "4", "cd": 25, "elapsed": True})
        self.assertEqual(self.out["fill_epoch_end"], {"cd": 0, "hint": True})


class TestApiAcceptsDashboardConfig(unittest.TestCase):
    """What collect() now sends must validate and save through the API."""

    def test_party_countdown_epoch_roundtrip(self):
        engine = PresenceEngine(dict(BASE))
        with tempfile.TemporaryDirectory() as tmp:
            ctx = DashboardContext(engine, Path(tmp) / "config.json",
                                   Path(tmp) / "profiles", Path(tmp) / "presets")
            config = dict(BASE, party={"current": 2, "max": 5},
                          start_timestamp=1700000000,
                          end_timestamp={"minutes_from_now": 50})
            code, data = handle_api("POST", "/api/config",
                                    {"config": config}, ctx)
            self.assertEqual(code, 200, data)
            saved = json.loads((Path(tmp) / "config.json").read_text())
            self.assertEqual(saved["party"], {"current": 2, "max": 5})
            self.assertEqual(saved["start_timestamp"], 1700000000)
            self.assertEqual(saved["end_timestamp"], {"minutes_from_now": 50})


if __name__ == "__main__":
    unittest.main()
