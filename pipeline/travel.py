"""Where people walked and drove on the Moon, and where robots drove, in metres east and north of each lander.

site/data/travel.json         every path, stop and total, one entry per site
site/data/steps/NN.json       Apollo 11, 12 and 14 second by second, with NASA's note on what each astronaut was doing
site/data/ask-first/yutu2.json  Yutu-2's path. Its file states no licence, so it stays out of git

Sources, all expected in raw/travel (see DATASETS.md):
  a11 a12 a14   LROC mission shapefiles, NASA PDS (Gonzales et al. 2019)
  a17           traverse and control points, USGS/DLR/PDS (Haase et al. 2019)
  a15_site_traverse_map.jpg, a16_site_traverse_map1.jpg and the two a1x_site_hires_img.jpg, NASA PDS Geosciences Node
  pmc/ncomms9880-f1.jpg   figure 1d of Ling et al. 2015, CC BY 4.0
  yutu2.txt     Roncoroni et al. 2024
  Lunokhod 2    tables 6 and 7 of Karachevtseva et al. 2017, typed in below

Apollo 15, Apollo 16 and Yutu are traced from printed maps. The line is followed pixel by pixel between hand-picked turning points,
then bent so that the known places on it fall where they are in the photos. Those paths are estimates and are marked "e"; the others are reconstructions and are marked "o", for modeled.
"""
import heapq, json, math, re
from pathlib import Path
import cv2, numpy as np, shapefile
from PIL import Image
from scipy.interpolate import RBFInterpolator

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "raw/travel", ROOT / "site/data"
R = 1737400
PLAIN = {"MET": "tool cart", "MESA": "equipment bay", "HTC": "tool carrier", "ALSCC": "close-up camera", "ASLCC": "close-up camera", "LEC": "equipment line", "SWC": "solar wind sheet", "SIDE": "ion detector", "RTG": "nuclear battery",
         "DAC": "movie camera", "PSEP": "seismometer", "PSE": "seismometer", "SEQ bay": "instrument bay", "ETB": "equipment bag", "CCIG": "gas gauge", "LSM": "magnetometer", "LPM": "portable magnetometer", "SESC": "sealed sample can", "EMU": "spacesuit",
         "SPB": "saddlebag", "RCU": "chest pack", "ALSRC": "rock box", "SRC": "rock box", "LRRR": "laser reflector", "SWS": "solar wind detector", "PLSS": "backpack", "EASEP": "instruments", "OPS": "backup oxygen pack", "CPLEE": "particle detector",
         "CLPEE": "particle detector", "ALSEP": "instrument", "LM": "lander", "+Z": "front", "-Z": "rear", "+Y": "right-hand", "-Y": "left-hand"}  # NASA's abbreviations in everyday words
CREW = {11: ("Armstrong", "Aldrin"), 12: ("Conrad", "Bean"), 14: ("Shepard", "Mitchell")}


def length(p): return float(np.hypot(*np.diff(np.asarray(p, float), axis=0).T).sum())


def thin(p, tol):
    """Douglas-Peucker: drops points that lie within tol metres of the line through their neighbours."""
    p = np.asarray(p, float); keep = np.zeros(len(p), bool); keep[[0, -1]] = True; todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        d, q = p[b] - p[a], p[a + 1:b] - p[a]; n = float(d @ d); t = np.clip(q @ d / n, 0, 1) if n else np.zeros(len(q)); e = np.hypot(*(q - t[:, None] * d).T); i = int(e.argmax())
        if e[i] > tol: i += a + 1; keep[i] = True; todo += [(a, i), (i, b)]
    return p[keep]


def flat(p, digits=1): return [round(float(v), digits) for xy in p for v in xy]


# ---------------------------------------------------------------- Apollo 11, 12 and 14: points with a time, joined by drawn pieces

def read(f): return [(s.shape.points, s.record.as_dict()) for s in shapefile.Reader(str(f)).iterShapeRecords()]


def timed(n):
    folder = next((RAW / f"a{n}").rglob(f"APOLLO_{n}_EQUIPMENT.SHP")).parent
    x0, y0 = next(p[0] for p, r in read(folder / f"APOLLO_{n}_EQUIPMENT.SHP") if r["Equipment"] == "LM descent stage")
    k = math.cos(y0 / R) / math.cos(math.radians(1 if n == 11 else 3)); at = lambda p: [((x - x0) * k, y - y0) for x, y in p]
    sec = lambda t: sum(int(v) * w for v, w in zip(t.split(":"), (3600, 60, 1)))
    def tidy(s):
        s = re.sub(r"\s*\((?:see|see also) [^)]*\)|\s*\(AS1\d[^)]*\)", "", s or "").replace("’", "'")
        for a, b in zip(("CDR", "LMP"), CREW[n]): s = s.replace(a, b)
        s = re.sub(r"(tak(?:es|ing|en)|photos?) (AS1\d-\d+-\d+(?: (?:to|and|through) (?:AS1\d-\d+-)?\d+)?)", lambda m: (m[1] if m[1].startswith("photo") else f"{m[1]} photo{'s' if ' ' in m[2] else ''}") + " " + m[2], s)
        for a, b in PLAIN.items(): s = re.sub(r"(?:(?<=\bat )|(?<=\bto )|(?<=\bfrom )|(?<=\bof )|(?<=\bnear )|(?<=\bon )|(?<=\bin )|(?<=\btoward )|(?<=\btowards )|(?<=\bbehind ))" + re.escape(a) + r"(?![A-Za-z0-9])", "the " + b, s); s = re.sub(r"(?<![A-Za-z0-9])" + re.escape(a) + r"(?![A-Za-z0-9])", b, s)
        return re.sub(r"\s+", " ", s).strip()
    out, steps = [], []
    for eva in (1, 2):
        for role, who in zip(("CDR", "LMP"), CREW[n]):
            f = folder / f"APOLLO_{n}-{eva}_{role}_PTS.SHP"
            if not f.exists(): continue
            pts = sorted(((sec(r["G_E_Time"]), r["ID"], at(p)[0], tidy(r["Status"])) for p, r in read(f)), key=lambda q: (q[1]))
            pieces = [np.array(at(p)) for p, _ in read(folder / f"APOLLO_{n}-{eva}_{role}_PATHS.SHP")]; line, gaps, late = [pts[0][2]], 0, 0; rows = [[pts[0][0], *pts[0][2], pts[0][3]]]
            for a, b in zip(pts, pts[1:]):
                A, B = np.array(a[2]), np.array(b[2]); best = None
                for q in pieces:
                    for z in (q, q[::-1]):
                        miss = math.dist(z[0], A) + math.dist(z[-1], B)
                        if best is None or miss < best[0]: best = (miss, z)
                if best[0] > 1 and math.dist(A, B) > 1: gaps += 1
                via = best[1] if best[0] <= 1 else np.array([A, B]); via = thin(via, .25); d = np.r_[0, np.hypot(*np.diff(via, axis=0).T).cumsum()]; T = max(b[0], a[0]); late += b[0] < a[0]
                for q, s in list(zip(via, d))[1:-1]: rows.append([a[0] + (T - a[0]) * s / (d[-1] or 1), *q, None])
                rows.append([T, *B, b[3]]); line += [tuple(q) for q in via[1:]]
            t0 = min(p[0] for p in pts); print(f"Apollo {n} walk {eva} {who}: {length(line):.0f} m, {len(pts)} points, {gaps} joined by a straight line, {late} out of order")
            out.append(dict(by=who, eva=eva, on="foot", sure="o", km=round(length(line) / 1000, 2), t=[pts[0][0], max(p[0] for p in pts)], p=flat(thin(line, .4))))
            steps.append(dict(by=who, eva=eva, p=[[round(r[0]), round(float(r[1]), 1), round(float(r[2]), 1)] + ([r[3]] if r[3] else []) for r in rows]))
    call = {"Flag": "Flag", "LRRR": "Laser reflector", "PSEP": "Seismometer", "TV camera": "TV camera", "Central Station": "Instruments", "MET (final location)": "Tool cart"}
    stops = [dict(n=r["Station"] if n == 12 else f"Station {r['Station']}", x=round(at(p)[0][0]), y=round(at(p)[0][1])) for p, r in read(folder / f"APOLLO_{n}_STATIONS.SHP") if r["Station"] not in ("LM", "ALSEP", "Surveyor III", "North Mound", "South Mound")]
    stops = [dict(s, n=s["n"].split(" - ")[0]) for s in stops if not s["n"].endswith(("2nd station", "3rd station"))]
    gear = [dict(n=call[r["Equipment"]], x=round(at(p)[0][0], 1), y=round(at(p)[0][1], 1)) for p, r in read(folder / f"APOLLO_{n}_EQUIPMENT.SHP") if r["Equipment"] in call and (n > 11 or r["Equipment"] != "Central Station")]
    (OUT / "steps").mkdir(parents=True, exist_ok=True); (OUT / f"steps/{n}.json").write_text(json.dumps(steps, separators=(",", ":"), ensure_ascii=False))
    return dict(paths=out, stops=stops, gear=gear)


# ---------------------------------------------------------------- Apollo 17: drives mapped on LRO photos

def apollo17():
    f = RAW / "a17/Apollo17_PDS_Hasse/EXTRAS/GIS"; lam0, phi = math.radians(30.7), math.radians
    def utm(lon, lat):  # transverse Mercator on a sphere, scale 1, as in the file's projection
        b = math.cos(phi(lat)) * math.sin(phi(lon) - lam0); return 500000 + R * math.atanh(b), R * math.atan2(math.tan(phi(lat)), math.cos(phi(lon) - lam0))
    ctl = {r["Point-Name"]: utm(*p[0]) for p, r in read(f / "APOLLO17_CONTROLPOINTS_2018.SHP")}; x0, y0 = ctl["LM"]
    seg = [np.array(p) - (x0, y0) for p, _ in read(f / "APOLLO17_TRAVERSE_2018.SHP")]
    way = {1: [4, 5, 6], 2: [3, ~0, 1, 2], 3: [7, 8]}; out = []
    for eva, parts in way.items():
        line = np.vstack([seg[i] if i >= 0 else seg[~i][::-1] for i in parts]); jump = [round(math.dist(seg[a][-1] if a >= 0 else seg[~a][0], seg[b][0] if b >= 0 else seg[~b][-1])) for a, b in zip(parts, parts[1:])]
        print(f"Apollo 17 drive {eva}: {length(line):.0f} m, joins {jump} m apart, starts {line[0].round()} ends {line[-1].round()}"); out.append(dict(by="Cernan and Schmitt", eva=eva, on="rover", sure="o", km=round(length(line) / 1000, 1), p=flat(thin(line, 1))))
    stops = [dict(n=f"Station {m[1]}", x=round(p[0] - x0), y=round(p[1] - y0), eva=1 if m[1] == "1" else 2 if m[1] in "2345" else 3) for k, p in ctl.items() if (m := re.match(r"Station (\d), LRV", k))]
    gear = [dict(n=a, x=round(ctl[b][0] - x0, 1), y=round(ctl[b][1] - y0, 1)) for a, b in (("Flag", "US flag"), ("Instruments", "ALSEP C/S"))]
    return dict(paths=out, stops=stops, gear=gear)


# ---------------------------------------------------------------- Paths traced from printed maps

def follow(ink, way):
    """Cheapest route over the drawn line between the turning points. ink is 1 on the line and 0 on blank paper."""
    cost = 1 / (.03 + np.clip(ink, 0, 1)); H, W = cost.shape; out = []
    for (ax, ay), (bx, by) in zip(way, way[1:]):
        a, b = (round(ay), round(ax)), (round(by), round(bx)); best, back, heap = {a: 0}, {}, [(0, a)]
        while heap:
            c, (y, x) = heapq.heappop(heap)
            if (y, x) == b: break
            if c > best[y, x]: continue
            for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                q = (y + dy, x + dx)
                if not (0 <= q[0] < H and 0 <= q[1] < W): continue
                e = c + (cost[y, x] + cost[q]) / 2 * math.hypot(dy, dx)
                if e < best.get(q, 1e18): best[q] = e; back[q] = (y, x); heapq.heappush(heap, (e, q))
        leg = [b]
        while leg[-1] != a: leg.append(back[leg[-1]])
        out += [(x, y) for y, x in leg[::-1]][bool(out):]
    p = np.array(out, float); k = np.ones(11) / 11; q = np.pad(p, ((5, 5), (0, 0)), "edge"); q = np.c_[np.convolve(q[:, 0], k, "valid"), np.convolve(q[:, 1], k, "valid")]; q[[0, -1]] = p[[0, -1]]
    return q


def bend(known):
    """Map pixels to metres: a straight stretch and turn, plus the smooth bend that puts every known place where it belongs."""
    a, b = np.array([k[:2] for k in known], float), np.array([k[2:] for k in known], float); A = np.linalg.lstsq(np.c_[a, np.ones(len(a))], b, rcond=None)[0]
    off = np.hypot(*(np.c_[a, np.ones(len(a))] @ A - b).T); print("  before bending, known places are off by", off.round().astype(int).tolist(), "m")
    return RBFInterpolator(a, b, kernel="thin_plate_spline", degree=1)


# Metres east and north of the lander, read off NASA's station photos (Apollo 15 and 16 site_hires_img) after those were matched to the page's own
# site photos: Apollo 15 with 6 matching areas, typical miss 5 m, and Apollo 16 with 53, typical miss 3 m. The hand-drawn circles add about 15 m.
A15 = dict(LM=(0, 0), S1=(-692, -3129), S2=(-1201, -3660), S3=(-424, -1871), S4=(813, -3119), S6=(1357, -4779), S6A=(1089, -4756), S7=(969, -4548), S9=(-1621, -62), S9A=(-1904, -77), S10=(-2005, 94))
A16 = dict(LM=(0, 0), S4=(421, -3815), NorthRay=(-446, 4851), Kiva=(-1496, 4048), Palmetto=(-74, 1656), Flag=(-1574, 67), Spook=(-700, -215))


def ink(name, box, zoom=2, white=False):
    g = np.array(Image.open(RAW / name).convert("L").crop(box), "f4"); g = cv2.resize(g, None, fx=zoom, fy=zoom, interpolation=cv2.INTER_CUBIC)
    if white: lo = cv2.medianBlur(g.astype("u1"), 15).astype("f4"); return np.clip((g - lo - 15) / 50, 0, 1)
    return np.clip((200 - g) / 120, 0, 1)


def traced(name, box, zoom, known, ways, white=False):
    g, to = ink(name, box, zoom, white), bend(known); return {k: to(follow(g, w)) for k, w in ways.items()}


def apollo15():  # pixels are those of the crop, enlarged twice
    px = dict(LM=(607, 97), S1=(398, 1010), S2=(246, 1188), S3=(483, 650), S4=(828, 1024), S6=(965, 1512), S6A=(890, 1508), S7=(862, 1442), S9=(143, 102), S9A=(77, 102), S10=(40, 54))
    ways = {
        1: [(607, 137), (455, 290), (418, 350), (320, 450), (315, 510), (402, 695), (377, 920), px["S1"], (368, 1090), (330, 1155), px["S2"], (262, 1110), (368, 1090), px["S1"], px["S3"], (535, 370), (607, 137)],
        2: [(610, 137), (645, 200), (625, 350), (655, 545), (700, 605), (683, 685), (725, 915), (790, 1022), (838, 1222), (873, 1405), px["S6"], px["S6A"], px["S7"], (873, 1405), (838, 1222), (845, 1160), px["S4"], (790, 1022), (725, 915), (683, 685), (655, 620), (655, 545), (625, 350), (645, 200), (610, 137)],
        3: [(578, 90), (405, 42), (285, 45), px["S9"], px["S9A"], px["S10"], (300, 57), (455, 73), (578, 106)]}
    p = traced("a15_site_traverse_map.jpg", (560, 740, 1100, 1530), 2, [(*px[k], *A15[k]) for k in px], ways)
    # The map also marks station 3, but the crew ran out of time and drove past it (Apollo 15 Mission Report, 4.12.2)
    stops = [(1, 1), (2, 1), (6, 2), ("6A", 2), (7, 2), (4, 2), (9, 3), ("9A", 3), (10, 3)]
    return drawn(p, "Scott and Irwin", "rover"), [dict(n=f"Station {n}", x=A15[f"S{n}"][0], y=A15[f"S{n}"][1], eva=e) for n, e in stops]


def apollo16():
    at = lambda x, y: (x * 1.02, y * 1.02); px = {k: at(*v) for k, v in dict(LM=(391, 1112), S4=(438, 1903), NorthRay=(335, 75), Kiva=(115, 232), Palmetto=(392, 755), Flag=(68, 1067), Spook=(244, 1134)).items()}
    st = {k: at(*v) for k, v in {"1": (82, 1105), "2": (213, 1096), "4": (438, 1903), "5": (444, 1781), "6": (385, 1698), "8": (222, 1679), "9": (268, 1595), "11": (396, 167), "13": (467, 322)}.items()}
    ways = {
        1: [at(360, 1102), at(300, 1080), st["2"], st["1"], st["2"], at(300, 1080), at(360, 1102)],
        2: [at(423, 1128), at(462, 1380), at(418, 1520), at(434, 1720), st["5"], st["4"], st["5"], at(434, 1720), st["6"], at(330, 1702), st["8"], st["9"], at(300, 1480), at(357, 1262), at(384, 1138)],
        3: [at(398, 1082), at(488, 795), at(537, 570), at(540, 430), at(518, 340), st["13"], at(442, 220), st["11"], at(442, 220), st["13"], at(518, 340), at(540, 430), at(537, 570), at(488, 795), at(398, 1082)]}
    g, to = ink("a16_site_traverse_map1.jpg", (130, 20, 290, 530), 4), bend([(*px[k], *A16[k]) for k in px]); p = {k: to(follow(g, w)) for k, w in ways.items()}
    xy = {k: to(np.array([v]))[0] for k, v in st.items()}
    return drawn(p, "Young and Duke", "rover"), [dict(n=f"Station {k}", x=round(float(xy[k][0])), y=round(float(xy[k][1])), eva=e) for k, e in (("1", 1), ("2", 1), ("4", 2), ("5", 2), ("6", 2), ("8", 2), ("9", 2), ("11", 3), ("13", 3))]


def drawn(p, by, on): return [dict(by=by, eva=k, on=on, sure="e", km=round(length(v) / 1000, 1), p=flat(thin(v, 5), 0)) for k, v in p.items()]


def yutu():
    way = [(833, 222), (925, 147), (1037, 250), (1035, 493), (845, 595), (842, 805), (858, 960), (856, 1000), (853, 1035), (852, 1070), (850, 1105), (780, 1137), (560, 1225), (442, 1100), (291, 1133), (436, 918), (430, 780), (545, 655)]
    g = ink("pmc/ncomms9880-f1.jpg", (425, 350, 735, 672), 4, True); p = follow(g, way); m = 105 / 5; p = np.c_[p[:, 0] - 827, 390 - p[:, 1]] / m
    return p


def yutu2():
    a = np.genfromtxt(RAW / "yutu2.txt", skip_header=1, delimiter="\t", filling_values=np.nan); p = a[:, :2]
    k = np.ones(41) / 41; q = np.pad(p, ((20, 20), (0, 0)), "edge"); q = np.c_[np.convolve(q[:, 0], k, "valid"), np.convolve(q[:, 1], k, "valid")]; q[[0, -1]] = p[[0, -1]]  # evens out steps of a few centimetres
    print(f"Yutu-2: {length(p):.0f} m as listed, {length(q):.0f} m evened out, last point {p[-1].round()}"); return q


# Lunokhod 2: places on its route with their dates in 1973, longitude and latitude, from tables 6 and 7 of Karachevtseva et al. 2017 (good to about 2 m).
# The rover went over some ground three times, so a few places come up twice. Between them we only know the length by lunar day.
LUNOKHOD2 = [("", 30.40754, 25.99910), ("", 30.40705, 25.99947), ("", 30.40776, 25.99926), ("9 Feb", 30.43749, 25.97350), ("11 Feb", 30.45223, 25.90731), ("", 30.45234, 25.89795), ("12 Feb", 30.45742, 25.87743), ("19 Feb", 30.44376, 25.74316),
             ("", 30.45239, 25.73441), ("", 30.47531, 25.76436), ("12 Mar", 30.47489, 25.76455), ("", 30.45239, 25.73441), ("14 Mar", 30.48155, 25.79006), ("15 Mar", 30.54591, 25.80803), ("16 Mar", 30.61975, 25.79995), ("18 Mar", 30.72665, 25.80347),
             ("21 Mar", 30.84048, 25.82145), ("", 30.87385, 25.78983), ("11 Apr", 30.89129, 25.79523), ("", 30.87385, 25.78983), ("", 30.89013, 25.78517), ("16 Apr", 30.90668, 25.79656), ("", 30.92409, 25.78380), ("22 Apr", 30.91493, 25.82212), ("", 30.92211, 25.83233)]


def lunokhod2():
    (_, l0, b0), k = LUNOKHOD2[0], math.radians(1) * R; p = [((l - l0) * k * math.cos(math.radians(b0)), (b - b0) * k) for _, l, b in LUNOKHOD2]
    print(f"Lunokhod 2: {length(p) / 1000:.1f} km in straight lines between known places, 39.1 km published")
    return dict(paths=[dict(by="Lunokhod 2", eva=1, on="robot", sure="e", km=39.1, p=flat(p, 0))], stops=[dict(n=d, x=round(x), y=round(y)) for (d, _, _), (x, y) in zip(LUNOKHOD2, p) if d], gear=[dict(n="Lunokhod 2, stopped 10 May 1973", far=1, x=round(p[-1][0]), y=round(p[-1][1]))])


def main():
    foot = {n: timed(n) for n in CREW}; d15, s15 = apollo15(); d16, s16 = apollo16(); y = yutu(); print(f"Yutu: {length(y):.0f} m traced, 115 m published")
    lrv = {15: (26.13239, 3.6333, 26.13174, 3.63803), 16: (-8.9734, 15.5011, -8.9729, 15.5037), 17: (20.1911, 30.7723, 20.1896, 30.7769)}  # lander and parked rover, LROC 2016
    parked = {n: dict(n="Rover, parked", far=1, x=round((d - b) * math.radians(1) * R * math.cos(math.radians(a))), y=round((c - a) * math.radians(1) * R)) for n, (a, b, c, d) in lrv.items()}
    sites = {f"Apollo {n}": v for n, v in foot.items()} | {"Apollo 15": dict(paths=d15, stops=s15, gear=[parked[15]]), "Apollo 16": dict(paths=d16, stops=s16, gear=[parked[16]]), "Apollo 17": apollo17()}
    sites["Apollo 17"]["gear"].append(parked[17]); sites["Apollo 11"]["stops"].append(dict(n="Little West Crater", x=59.4, y=-8.1))  # where Armstrong stood to photograph it
    sites["Chang'e 3"] = dict(paths=[dict(by="Yutu", eva=1, on="robot", sure="e", km=.115, p=flat(thin(y, .1)))], stops=[], gear=[dict(n="Yutu, stopped", far=1, x=round(y[-1][0], 1), y=round(y[-1][1], 1))])
    a, b, c, d = 38.23764, -35.00163, 38.3150, -35.0081  # Luna 17 and where Lunokhod 1 stopped, LROC 2016
    sites["Luna 17"] = dict(paths=[], stops=[], gear=[dict(n="Lunokhod 1, stopped", far=1, x=round((d - b) * math.radians(1) * R * math.cos(math.radians(a))), y=round((c - a) * math.radians(1) * R))]); sites["Luna 21"] = lunokhod2()
    (OUT / "travel.json").write_text(json.dumps(sites, separators=(",", ":"), ensure_ascii=False))
    q = yutu2(); (OUT / "ask-first").mkdir(exist_ok=True); (OUT / "ask-first/yutu2.json").write_text(json.dumps({"Chang'e 4": dict(paths=[dict(by="Yutu-2", eva=1, on="robot", sure="o", km=round(length(q) / 1000, 2), p=flat(thin(q, .25)))], stops=[], gear=[dict(n="March 2023", far=1, x=round(q[-1][0]), y=round(q[-1][1]))])}, separators=(",", ":")))


if __name__ == "__main__": main()
