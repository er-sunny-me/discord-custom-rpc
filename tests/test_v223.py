"""v2.23 tests: local dashboard rotator row editor (cloud parity).

The local rotator editor used to be a raw JSON textarea; cloud mode
already had rows. The row editor must round-trip entries exactly:
extra fields from config.json (activity_type, images, buttons) ride
along untouched, an absent details/state keeps inheriting, and an
explicit "" keeps clearing.

Run: python -m unittest discover -s tests -v
"""

import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

HARNESS = r"""
const els = {};
function makeEl(id) {
  return {id, value: "", checked: false, textContent: "", className: "",
    style: {}, innerHTML: "", children: [], disabled: false,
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
  el("autostop_minutes").value = "0";
  el("countdown_minutes").value = "0";
}
// fill() -> collect() round-trips entries exactly, extra fields and
// the absent-vs-empty distinction included.
reset();
fill({client_id: "123456789", details: "Base", rotator: {
  enabled: true, interval_seconds: 45, shuffle: true, entries: [
    {details: "Coding", state: "In the zone", duration_seconds: 300},
    {activity_type: "listening", details: "Lo-fi", state: ""},
    {large_image: "art", buttons: [{label: "Site", url: "https://x.dev"}]},
  ]}});
out.roundtrip = collect().rotator;
// Reorder, duplicate, delete, add: order in collect() follows the rows.
reset();
fill({client_id: "123456789", rotator: {enabled: true, entries: [
  {details: "A"}, {details: "B"}, {details: "C"}]}});
moveRotRow(2, -1);            // A C B
dupRotRow(0);                 // A A C B
delRotRow(3);                 // A A C
addRotRow();                  // blank row, untouched -> dropped
out.edited = collect().rotator.entries.map(e => e.details);
// A field typed then cleared stays "" (clears the base for that
// entry); a never-touched field stays absent (inherits).
reset();
fill({client_id: "123456789", rotator: {enabled: true, entries: [
  {details: "A", state: "S"}]}});
rotRows[0].details = "";
out.cleared = collect().rotator.entries[0];
// Bad duration is a clear error, not a silent drop.
reset();
fill({client_id: "123456789", rotator: {enabled: true, entries: [
  {details: "A", duration_seconds: 3}]}});
try { collect(); out.bad_duration = "no error"; }
catch (e) { out.bad_duration = e.message; }
// No rotator in config + toggle off = no rotator key saved; toggling
// on offers the two starter rows.
reset();
fill({client_id: "123456789"});
out.absent = "rotator" in collect();
el("rot_enabled").checked = true; rotToggled();
out.starter = collect().rotator.entries.map(e => e.details);
// A disabled rotator with no entries stays entry-less (no starter
// rows silently injected on save).
reset();
fill({client_id: "123456789", rotator: {enabled: false, entries: []}});
out.empty_kept = collect().rotator;
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node not available")
class TestRotatorRowEditor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from dashboard_ui import DASHBOARD_HTML
        script = re.search(r"<script>(.*)</script>", DASHBOARD_HTML, re.S).group(1)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "dash_test.js"
            path.write_text(HARNESS + script + SCENARIOS, encoding="utf-8")
            result = subprocess.run(["node", str(path)], capture_output=True,
                                    text=True, timeout=30)
        assert result.returncode == 0, result.stderr
        cls.out = json.loads(result.stdout.strip().splitlines()[-1])

    def test_roundtrip_preserves_extra_fields_and_empty(self):
        self.assertEqual(self.out["roundtrip"], {
            "enabled": True, "interval_seconds": 45, "shuffle": True,
            "entries": [
                {"details": "Coding", "state": "In the zone",
                 "duration_seconds": 300},
                {"activity_type": "listening", "details": "Lo-fi",
                 "state": ""},
                {"large_image": "art",
                 "buttons": [{"label": "Site", "url": "https://x.dev"}]},
            ]})

    def test_reorder_duplicate_delete_add(self):
        self.assertEqual(self.out["edited"], ["A", "A", "C"])

    def test_cleared_field_stays_empty_string(self):
        self.assertEqual(self.out["cleared"], {"details": "", "state": "S"})

    def test_bad_duration_errors_clearly(self):
        self.assertIn("5-86400", self.out["bad_duration"])

    def test_absent_rotator_and_starter_rows(self):
        self.assertFalse(self.out["absent"])
        self.assertEqual(self.out["starter"],
                         ["First status", "Second status"])

    def test_disabled_empty_rotator_kept(self):
        self.assertEqual(self.out["empty_kept"]["entries"], [])
        self.assertFalse(self.out["empty_kept"]["enabled"])


class TestDashboardHtml(unittest.TestCase):
    def test_row_editor_replaces_json_textarea(self):
        from dashboard_ui import DASHBOARD_HTML
        self.assertIn('id="rot_rows"', DASHBOARD_HTML)
        self.assertIn('id="rot_now"', DASHBOARD_HTML)
        self.assertNotIn("rot_entries", DASHBOARD_HTML)


if __name__ == "__main__":
    unittest.main()
