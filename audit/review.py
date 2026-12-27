"""Independent standard-library checks on the decision tables, air runs and CAD."""
from collections import Counter
import csv
import json
from math import pi, sin, sqrt
from pathlib import Path
from statistics import fmean
import struct

ROOT = Path(__file__).resolve().parents[1]
D = ROOT / "data"
P = json.loads((ROOT / "study/protocol.json").read_text())
SEL = json.loads((D / "selected.json").read_text())
HEAD = {"hand": (92., 60., 8., 12, 5, 1.25), "rain": (210., 154., 6., 20, 9, 1.05)}
ARMS = ["asFound", "park", "design", "both"]


def table(filename):
    with (D / (filename + ".csv")).open(encoding="utf-8") as f:
        return list(csv.DictReader(f))


def close(a, b, eps=2e-8):
    assert abs(float(a) - float(b)) <= eps, (a, b, eps)


def check_search():
    poses, designs, stages = [table(n) for n in ("parking", "structures", "switches")]
    assert (len(poses), len(designs), len(stages)) == (32, 384, 96)
    for r in poses + designs + stages:
        close(float(r["heldShare"]) + float(r["worst5Share"]), r["loss"])
    for k, (_, _, _, n, _, _) in HEAD.items():
        angular = [r for r in poses if r["family"] == k]
        best = min(float(r["loss"]) for r in angular)
        a = min(int(r["angle"]) for r in angular if float(r["loss"]) <= best + .01)
        assert a == SEL[k]["angle"]
        candidates = []
        for r in designs:
            if r["family"] != k:
                continue
            edge = float(r["edge"]) ** 2
            inner = (n - 2 * edge) / (n - 2)
            weights = [edge] + [inner] * (n - 2) + [edge]
            close(sum(weights), n)
            x2 = [(i / (n - 1) - .5) ** 2 for i in range(n)]
            value = sum(w * v for w, v in zip(weights, x2)) / sum(x2) * (float(r["span"]) / .9)**2
            close(value, r["moment"])
            ok = .9 <= value <= 1.1 and .75 <= min(weights) and max(weights) <= 1.35
            assert int(ok) == int(r["eligible"])
            if ok:
                candidates.append(r)
        best = min(candidates, key=lambda x: (float(x["loss"]), float(x["fall"])))
        assert int(best["id"]) == SEL[k]["designID"]
        for key in ("fall", "span", "edge"):
            close(SEL[k]["profile"][key], best[key])
        assert SEL[k]["profile"]["vent"] == (best["vent"] == "true")
        step = min((r for r in stages if r["family"] == k), key=lambda x: float(x["loss"]))
        assert all(float(step[name]) == x for name, x in SEL[k]["stage"].items())
    print("Recovered both parking choices, two-stage controls and both constrained plate designs.")


def index(rows):
    m = {(r["family"], r["arm"], int(r["id"])): r for r in rows}
    assert len(m) == len(rows)
    return m


def budget(r):
    start = float(r["init"])
    close(float(r["early"]) + float(r["v30"]), start)
    close(float(r["late"]) + float(r["left"]), r["v30"])
    close(float(r["challenged"]) + float(r["leftOpen"]), r["v30"])
    close(max(float(r["peakStill"]), float(r["peakOpen"])), r["peak5"])
    close((float(r["v30"]) + float(r["peak5"])) / start, r["loss"])
    for k in ("v30", "late", "left", "challenged", "leftOpen", "peakStill", "peakOpen"):
        assert -1e-7 <= float(r[k]) <= start + 1e-7
    assert float(r["peakStill"]) <= float(r["late"]) + 1e-7
    assert float(r["peakOpen"]) <= float(r["challenged"]) + 1e-7


def draws(n):
    # Reconstruct Mulberry32 and generate the same paired bootstrap indices.
    state = P["seeds"]["bootstrap"]
    mask = 2**32 - 1
    for _ in range(P["bootstrap"]):
        sample = []
        for _ in range(n):
            state = (state + 0x6d2b79f5) & mask
            t = ((state ^ (state >> 15)) * (state | 1)) & mask
            t ^= (t + (t ^ (t >> 7)) * (t | 61)) & mask
            sample.append(((t ^ (t >> 14)) * n) >> 32)
        yield sample


def sign(x):
    return "up" if x > .01 else "down" if x < -.01 else "tie"


def inspect_panel(split, gas):
    ref = json.loads((D / (split + ".json")).read_text())
    air = json.loads((D / "air-summary.json").read_text())[split]
    js = index(table(split))
    compiled = index([r for r in gas if r["panel"] == split])
    inputs = table(split + "-inputs")
    n = P["trials"][split]
    assert len(inputs) == n and set(js) == set(compiled) and len(js) == 8*n
    changes = Counter()
    obs = list(draws(n))
    for k, (L, W, T, *_rest) in HEAD.items():
        for arm in ARMS:
            for i, c in enumerate(inputs, 1):
                r = js[k, arm, i]
                volume = L*W*T*float(c["scale"])**2*float(c["gapScale"])*float(c["fill"])*.001
                close(volume, r["init"])
                close(volume, compiled[k, arm, i]["init"])
                budget(r)
            for metric in ("v30", "late", "peak5", "challenged", "loss"):
                def vector(source, label, m=metric):
                    return [float(source[k, label, j][m]) for j in range(1, n+1)]
                main = vector(js, arm)
                alt = vector(compiled, arm)
                close(fmean(main), ref[k]["summary"][arm]["mean"][metric])
                close(fmean(alt), air[k][arm]["mean"][metric])
                if arm == "asFound":
                    continue
                delta = [v-b for v, b in zip(main, vector(js, "asFound"))]
                other = [v-b for v, b in zip(alt, vector(compiled, "asFound"))]
                summary = ref[k]["pairs"][arm+"-asFound"][metric]
                close(fmean(delta), summary["delta"])
                close(fmean(other), air[k][arm]["differences"][metric]["delta"])
                if metric != "loss":
                    for a, b in zip(delta, other):
                        changes[k, arm, metric, sign(a), sign(b)] += 1
                if metric in ("v30", "peak5"):
                    arr = sorted(sum(delta[idx] for idx in sample) / n for sample in obs)
                    for p, endpoint in ((.025, "low"), (.975, "high")):
                        t = p*(len(arr)-1)
                        j = int(t)
                        close(arr[j] + (arr[j+1] - arr[j])*(t-j), summary[endpoint])
    matrix = [r for r in table("air-changes") if r["panel"] == split]
    assert len(matrix) == 72
    for r in matrix:
        for direction in ("up", "tie", "down"):
            key = r["family"], r["arm"], r["metric"], r["instant"], direction
            assert changes[key] == int(r[direction]), (key, changes[key])
    print(split, n, "paired inputs, inventories, mean differences, primary intervals and 24 sign tables match.")


def plates():
    for k, (L, W, _, nr, nc, d) in HEAD.items():
        for filename in (k, k + "-" + str(SEL[k]["designID"])):
            b = (ROOT / ("models/" + filename + ".stl")).read_bytes()
            nf = struct.unpack_from("<I", b, 80)[0]
            assert len(b) == 84 + nf * 50
            edges = Counter()
            verts = set()
            volume = 0
            for face in struct.iter_unpack("<12fH", b[84:]):
                a, c, e = face[3:6], face[6:9], face[9:12]
                for p, q in [(a, c), (c, e), (e, a)]:
                    edges[p, q] += 1
                    verts.add(p)
                def cross(u, v):
                    return [u[i-2]*v[i-1]-u[i-1]*v[i-2] for i in range(3)]
                def dot(u, v):
                    return sum(x*y for x, y in zip(u, v))
                u = [x-y for x,y in zip(c,a)]
                v = [x-y for x,y in zip(e,a)]
                assert dot(cross(u,v), face[:3]) > 1e-7
                volume += dot(a, cross(c,e))/6
            assert all(t == 1 and edges[q,p] == 1 for (p,q),t in edges.items())
            assert len(verts) - len(edges)//2 + nf == 2 - 2*nr*nc
            holes = nr*nc*24*sin(2*pi/24)*(d/2)**2/2
            close(volume, (L*W-holes)*2, .02)
            print(filename, nf, "triangles,",nr*nc,"through holes. Oriented, closed, correct volume.")


def main():
    if not __debug__:
        raise SystemExit("Run with assertions enabled.")
    check_search()
    gas = table("finite-air")
    assert len(gas) == 8704
    for r in gas:
        budget(r)
    for name in ("holdout", "stress"):
        inspect_panel(name, gas)
    plates()


if __name__ == "__main__":
    main()
