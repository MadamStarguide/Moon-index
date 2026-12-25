"""Match OpenAlex papers (raw/papers/) to named places and landing sites, and write site/data/papers.json.

A paper is listed for a place only if its title names that place. For craters, the title or abstract must also call the name
a crater, basin or similar, because most craters share a surname with a person.
"""
import csv, gzip, html, json, math, re, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"dataset", "book-review", "editorial", "erratum", "reference-entry", "paratext", "retraction", "supplementary-materials", "grant", "peer-review"}
OTHER = re.compile(r"\b(Mars|Martian|Mercury|Mercurian|Venus|Venusian|Ceres|Vesta|Europa|Ganymede|Callisto|Titan|Io|Phobos|Pluto|Charon|Enceladus|asteroids?)\b")
MOON = re.compile(r"\b(lunar|moon|selen\w+)\b", re.I)
CAP = r"[A-Z][\w'.-]+"
AFTER = r"(?:'s)?(?:\s+(?:impact|lunar|mare|dark|central|multi-?ring|secondary|melt|young|Copernican))?\s+(?:crater|craters|basin|ejecta|rays?|rim|floor|peak|melts?|pyroclastic|region|area|swirls?|domes?|plateau|quadrangle|landing site)"
# Names that a mission, a common word or another feature also uses: only "<name> crater" or "<name> basin" counts.
STRICT = {"Apollo", "Lunar", "King", "Bell", "Love", "Young", "Lamb", "Hale", "Cook", "Rocket", "Smithson", "Carbon", "Wolf", "Short", "Bond", "Grace", "Moore", "Fermi", "Planck", "Curie", "Kepler", "Galilei", "Galileo", "Newton", "Cone", "Camelot", "North Ray", "Humboldt", "Orion"}
MISSION = {
    "Odysseus (IM-1)": r"\bIM-1\b|Odysseus|Nova-C", "Athena (IM-2)": r"\bIM-2\b|PRIME-1", "Blue Ghost 1": r"Blue Ghost(?! (?:Mission )?[2-9])",
    "SLIM": r"\bSLIM\b|Smart Lander for Investigating", "Chandrayaan-3": r"Chandrayaan-? ?3\b",
}
ROMAN = {1: "I", 3: "III", 5: "V", 6: "VI", 7: "VII"}


def fold(s):
    s = re.sub(r"[\u2010-\u2015\u2212]", "-", re.sub(r"[\u2018\u2019\u02bc`\u00b4\u2032]", "'", s or ""))
    return "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).replace("\u00f8", "o").replace("\u00df", "ss")


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"</?[a-zA-Z][^>]*>", "", html.unescape(s or "")))).strip()


def rules(kind, name):
    """(title pattern, context pattern or None)"""
    n = re.escape(fold(name)); word = rf"(?<![\w-]){n}(?![\w-])"
    if kind == "crater":
        after = rf"{word}(?:(?:,\s+|\s+and\s+|,\s+and\s+|/){CAP})*{AFTER}"
        if name in STRICT: return re.compile(rf"{word}(?: impact)? (?:crater|basin)\b"), None
        return re.compile(word), re.compile(rf"(?:[Cc]raters?|[Bb]asins?)\s+(?:{CAP}(?:,\s+|\s+and\s+|,\s+and\s+))*{word}|{after}")
    alts, last = [word], fold(name).split(" ", 1)[-1]
    q = re.escape(last)
    if kind == "sea" and " " in name: alts.append(rf"(?<![\w-]){q}(?![\w-])")
    if name.startswith("Rima"): alts.append(rf"Rimae? {q}\b|(?<![\w-]){q} [Rr]illes?\b")
    if name.startswith("Rupes"): alts.append(rf"(?<![\w-]){q} (?:[Ss]carp|[Ff]ault)\b")
    if name.startswith("Mon"): alts.append(rf"(?:Mons|Montes|Mount|Mt\.?) {q}\b" + (rf"|(?<![\w-])Rumker\b" if last == "Rumker" else "") + ("|Apennine Mountains|Apennine Front|lunar Apennines" if last == "Apenninus" else ""))
    if name.startswith("Vallis"): alts.append(rf"(?<![\w-]){q} [Vv]alley\b" + ("|Schroter'?s? [Vv]alley" if "Schroteri" in last else "") + ("|Alpine Valley" if last == "Alpes" else ""))
    return re.compile("|".join(alts)), None


def mission(n):
    if n in MISSION: return re.compile(MISSION[n])
    kind, num = n.rsplit(" ", 1); num = int(num)
    if kind == "Chang'e": return re.compile(rf"Chang ?'? ?[eE][\s-]*{num}(?!\d)|\bCE-?{num}(?!\d)")
    roman = rf"|{kind} {ROMAN[num]}\b" if kind == "Surveyor" and num in ROMAN else ""
    # also "Apollo 11, 12 and 15"
    return re.compile(rf"{kind}[\s-]+(?:\d+(?:,\s*|\s+and\s+|,\s+and\s+|\s*&\s*|/|-))*{num}(?!\d){roman}")


def load():
    seen = {}
    for f in sorted((ROOT / "raw/papers").glob("*.json.gz")):
        for w in json.load(gzip.open(f, "rt", encoding="utf8")):
            t = clean(w["title"])
            if w["bad"] or w["type"] in SKIP or len(t) < 12 or not w["year"] or re.match(r"(?i)(erratum|correction|reply|comment on|corrigendum|index|table of contents|front matter)", t): continue
            key = re.sub(r"\W", "", fold(t).lower()); w["title"] = t
            old = seen.get(key)
            if not old or (w["cites"], bool(w["doi"])) > (old["cites"], bool(old["doi"])): seen[key] = w
    out = list(seen.values())
    for w in out:
        w["t"], w["all"] = fold(w["title"]), fold(w["title"] + " . " + clean(w["abs"]))
        w["ok"] = bool(MOON.search(w["t"])) or not OTHER.search(w["t"])
    return [w for w in out if w["ok"]]


def pick(ws):
    """Up to four most cited, then up to three most cited from the last seven years."""
    ws = sorted(ws, key=lambda w: (-w["cites"], -w["year"])); top = ws[:4]
    return top + [w for w in ws[4:] if w["year"] >= 2019][:3]


def main():
    papers = load(); index, rows, by = {}, [], {}
    vocab = {}
    for i, w in enumerate(papers):
        for tok in set(re.findall(r"[\w']+", w["t"])): vocab.setdefault(tok, []).append(i)
    def add(name, ws):
        if not ws: return
        ids = []
        for w in pick(ws):
            if w["id"] not in index:
                index[w["id"]] = len(rows)
                rows.append([w["title"][:220], w["first"], w["n"], w["year"], w["src"], w["doi"] or w["id"], w["cites"]])
            ids.append(index[w["id"]])
        by[name] = [len(ws), *ids]
    with open(ROOT / "site/data/places.csv", encoding="utf8") as f: places = list(csv.DictReader(f))
    for p in places:
        tp, ctx = rules(p["kind"], p["name"])
        # any single word of the name narrows the search before the slower patterns run
        toks = [t for t in re.findall(r"[\w']+", fold(p["name"]).split(" ", 1)[-1] if p["kind"] != "crater" else fold(p["name"])) if len(t) > 1]
        cand = vocab.get(max(toks, key=len), []) if toks else []
        if p["name"] in ("Montes Apenninus", "Vallis Alpes", "Vallis Schröteri"): cand = range(len(papers))
        add(p["name"], [papers[i] for i in cand if tp.search(papers[i]["t"]) and (ctx is None or ctx.search(papers[i]["all"]))])
    js = (ROOT / "site/app.js").read_text(encoding="utf8"); js = js[js.index("const SITES"):js.index("const LAB")]
    for n in re.findall(r'\["([^"]+)",-?[\d.]+,-?[\d.]+,"\d{4}', js):
        pat = mission(n); add("@" + n, [w for w in papers if pat.search(w["t"])])
    (ROOT / "site/data/papers.json").write_text(json.dumps(dict(papers=rows, by=by), ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    return dict(corpus=len(papers), listed=len(rows), places=sum(k[0] != "@" for k in by), sites=sum(k[0] == "@" for k in by))


if __name__ == "__main__":
    print(json.dumps(main()))
