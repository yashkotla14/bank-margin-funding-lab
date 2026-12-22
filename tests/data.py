import json
from pathlib import Path
from statistics import median

data = json.loads(Path("public/brief.json").read_text())
q = data["nation"][-3]
assert q["REPDTE"] == "20260331"
assert (q["banks"], q["used"], q["assets"]) == (4279, 4278, 26145413963)
assert [round(400 * q[k] / q["earning"], 2) for k in ("income", "expense", "nii")] == [
    5.33,
    2.02,
    3.31,
]
assert sum(r["banks"] for r in data["nation"]) == 146968
assert sum(r["banks"] - r["used"] for r in data["nation"]) == 33
for r in data["banks"]:
    assert len(set(p["CERT"] for p in r["peers"])) == len(r["peers"])
    for p in r["peers"]:
        assert p["CERT"] != r["CERT"]
        assert 0.5 <= p["ASSET"] / r["ASSET"] <= 2
        assert abs(p["LNLSNET"] / p["ASSET"] - r["LNLSNET"] / r["ASSET"]) <= 0.15
assert [(r["CERT"], r["REPDTE"], r["gap"]) for r in data["banks"] if r["gap"]] == [
    (6672, "20190630", 16696)
]
r = data["banks"][-1]
assert (r["CERT"], r["NIMQ"], r["NIMYQ"]) == (12368, 1317000, 3.82)
print(
    "Validated FDIC anchors. Latest Regions peer median",
    median(400 * p["NIMQ"] / p["ERNAST2"] for p in r["peers"]),
)
