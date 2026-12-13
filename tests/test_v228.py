"""v2.28 tests: per-entry activity type in the local dashboard.

Rotator entries could already carry activity_type from config.json
(README's own example does), but the row editor only kept it as an
untouchable extra. Rows now edit it directly: absent = inherit the
base type, set = override for that entry. Cloud mode got the same
select plus the extra-field preservation local already had (its
dashboard used to drop entry type/buttons/images on save).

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
// Entry types round-trip; an entry without one stays without one
// (inherits the base type), extras still ride along untouched.
reset();
fill({client_id: "123456789", details: "Base", rotator: {
  enabled: true, interval_seconds: 45, entries: [
    {details: "Coding", state: "In the zone"},
    {activity_type: "listening", details: "Lo-fi", state: ""},
    {activity_type: "watching", large_image: "art"},
  ]}});
out.roundtrip = collect().rotator.entries;
// Changing a row's type writes activity_type; back to inherit removes it.
rotRows[0].type = "competing";
rotRows[1].type = null;
out.edited = collect().rotator.entries;
// Starter rows and added rows carry no type until one is picked.
reset();
fill({client_id: "123456789"});
el("rot_enabled").checked = true; rotToggled();
addRotRow();
rotRows[2].details = "Third";
out.starter = collect().rotator.entries;
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node not available")
class TestRotatorEntryType(unittest.TestCase):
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

    def test_entry_types_roundtrip_and_inherit(self):
        self.assertEqual(self.out["roundtrip"], [
            {"details": "Coding", "state": "In the zone"},
            {"activity_type": "listening", "details": "Lo-fi", "state": ""},
            {"activity_type": "watching", "large_image": "art"},
        ])

    def test_type_edit_and_back_to_inherit(self):
        self.assertEqual(self.out["edited"], [
            {"details": "Coding", "state": "In the zone",
             "activity_type": "competing"},
            {"details": "Lo-fi", "state": ""},
            {"activity_type": "watching", "large_image": "art"},
        ])

    def test_starter_and_added_rows_have_no_type(self):
        self.assertEqual(self.out["starter"], [
            {"details": "First status", "state": "One"},
            {"details": "Second status", "state": "Two"},
            {"details": "Third"},
        ])


if __name__ == "__main__":
    unittest.main()
