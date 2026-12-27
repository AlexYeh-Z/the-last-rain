"""Compile the finite-air solver and replay the frozen input panels."""
import argparse
import csv
import json
import os
from pathlib import Path
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
BUILD = ROOT / "build"
HEADS = {"hand": (92, 60, 8, 12, 5, 1.25, 75), "rain": (210, 154, 6, 20, 9, 1.05, 15)}
DEFAULT = dict(fall=0, span=.9, edge=1, vent=False)
ARMS = ["asFound", "park", "design", "both"]
HEADER = ("panel,family,id,arm,init,early,v30,late,left,challenged,leftOpen,"
          "peakStill,peakOpen,peak5,extra5,loss,suction30\n")


def cases(quick=False):
    selected = json.loads((DATA / "selected.json").read_text())
    for panel, source, n, diameter, gain, refine in [
        ("holdout", "holdout", 512, 1.2, 1, 1),
        ("stress", "stress", 128, 1.2, 1, 1),
        ("refined", "holdout", 64, 1.2, 1, 4),
        ("narrow", "holdout", 128, .4, 1, 1),
        ("wide", "holdout", 128, 2.4, 1, 1),
        ("slow", "holdout", 128, 1.2, .15, 1),
    ]:
        with (DATA / (source + "-inputs.csv")).open() as f:
            rows = list(csv.DictReader(f))
        for family, (L, W, T, nr, nc, d, limit) in HEADS.items():
            config = selected[family]
            for raw in rows[:2 if quick else n]:
                c = {name: float(x) for name, x in raw.items()}
                for arm in ARMS:
                    p = config["profile"] if arm in ("both", "design") else DEFAULT
                    if arm in ("both", "park"):
                        angle = max(0, min(limit, config["angle"] + c["error" + family.title()]))
                    else:
                        angle = c["angle" + family.title()]
                    pars = [L*c["scale"], W*c["scale"], T*c["gapScale"], nr, nc, d*c["boreScale"],
                            angle, p["fall"]+c["warp"], p["span"], p["edge"], int(p["vent"]),
                            c["sigma"], c["water"], c["air"], c["film"], c["cd"], c["jet"], c["nu"],
                            c["fill"], diameter, gain, refine]
                    yield f"{panel},{family},{int(c['id'])},{arm},", " ".join(map(str, pars)) + "\n"
        if quick:
            break


def run_batch(batch):
    inp = "".join(line for _, line in batch)
    out = subprocess.run([str(BUILD / "air")], input=inp, capture_output=True, text=True)
    if out.returncode:
        raise RuntimeError(out.stderr)
    lines = out.stdout.splitlines()
    if len(lines) != len(batch):
        raise RuntimeError("Incomplete pressure replay")
    return "".join(key + line + "\n" for (key, _), line in zip(batch, lines))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--jobs", type=int, default=2, choices=range(1, 33))
    parser.add_argument("--quick", action="store_true")
    parser.add_argument("--refresh", action="store_true", help="replace published finite-air CSV")
    a = parser.parse_args()
    if a.quick and a.refresh:
        parser.error("A quick run cannot replace the published CSV.")
    BUILD.mkdir(exist_ok=True)
    subprocess.run([os.environ.get("CXX", "c++"), "-std=c++17", "-O3", "-ffp-contract=off",
                    str(ROOT / "audit/air.cpp"), "-o", str(BUILD / "air")], check=True)
    tasks = list(cases(a.quick))
    t = time.monotonic()
    with ThreadPoolExecutor(max_workers=a.jobs) as pool:
        table = HEADER + "".join(pool.map(run_batch, [tasks[i:i+32] for i in range(0, len(tasks), 32)]))
    target = DATA / "finite-air.csv" if a.refresh else BUILD / ("quick.csv" if a.quick else "finite-air.csv")
    target.write_bytes(table.encode("ascii"))
    print(len(tasks), "records,", round(time.monotonic() - t, 1), "s,", target.name)
    if not a.quick and not a.refresh:
        print("Matches published bytes:", table.encode("ascii") == (DATA / "finite-air.csv").read_bytes())


if __name__ == "__main__":
    main()
