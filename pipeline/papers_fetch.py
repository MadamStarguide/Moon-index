"""Download the metadata of Moon papers from OpenAlex (CC0) into raw/papers/, one gzip file per slice.

Slices already on disk are skipped, so a stopped run can be started again.
"""
import gzip, json, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "raw" / "papers"
FIELDS = "id,doi,title,publication_year,type,authorships,primary_location,cited_by_count,abstract_inverted_index,is_retracted"
YEARS = ["<1970", "1970-1974", "1975-1984", "1985-1994", "1995-2001", "2002-2006", "2007-2009", *map(str, range(2010, 2027))]
PLACE = ["crater", "craters", "mare", "maria", "basin", "mons", "montes", "vallis", "rima", "rimae", "rille", "dorsum", "dorsa", "ridge", "rupes", "scarp", "catena", "sinus", "lacus", "palus", "oceanus", "procellarum",
         "apollo", "luna", "surveyor", '"chang\'e"', '"landing site"', "chandrayaan", '"blue ghost"', '"lunar swirl"', "domes"]
# Planetary science topics: the Moon plus a kind of place or a mission in the title or abstract. Every other topic: a named kind of place or mission in the title.
SETS = {
    "core": "primary_topic.id:T10406|T10325,title_and_abstract.search:((lunar OR moon) AND (" + " OR ".join(PLACE) + "))",
    "other": 'primary_topic.id:!T10406,primary_topic.id:!T10325,title.search:((lunar OR moon) AND (crater OR craters OR mare OR basin OR apollo OR "chang\'e" OR regolith OR basalt OR "landing site" OR soil))',
}


def get(url):
    for wait in (5, 15, 30, 0):
        try:
            time.sleep(1.1)  # searches this broad are limited to one a second
            with urllib.request.urlopen(url, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            if not wait: raise RuntimeError(f"{e} {e.read()[:300] if hasattr(e, 'read') else ''}") from e
            time.sleep(wait)


def text(index):
    words = sorted((p, w) for w, at in (index or {}).items() for p in at)
    return " ".join(w for _, w in words)


def pull(job):
    name, years = job
    out = OUT / f"{name}_{years.strip('<')}.json.gz"
    if out.exists(): return out.name, "kept"
    rows, page, more = [], 1, True
    while more:  # plain paging needs no key and reaches 10,000 results, so each slice stays below that
        q = urllib.parse.urlencode({"filter": f"{SETS[name]},publication_year:{years}", "per-page": 200, "page": page, "select": FIELDS})
        d = get("https://api.openalex.org/works?" + q)
        for w in d["results"]:
            a = w["authorships"] or []
            src = ((w["primary_location"] or {}).get("source") or {}).get("display_name")
            rows.append(dict(id=w["id"].rsplit("/", 1)[1], doi=(w["doi"] or "").replace("https://doi.org/", ""), title=w["title"], year=w["publication_year"], type=w["type"],
                             first=a[0]["author"]["display_name"] if a else "", n=len(a), src=src or "", cites=w["cited_by_count"], bad=w["is_retracted"], abs=text(w["abstract_inverted_index"])))
        assert d["meta"]["count"] < 10000, (job, d["meta"]["count"])
        more, page = page * 200 < d["meta"]["count"], page + 1
    tmp = out.with_suffix(".part")
    with gzip.open(tmp, "wt", encoding="utf8") as f: json.dump(rows, f)
    tmp.rename(out)
    return out.name, len(rows)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(1) as ex:
        for r in ex.map(pull, [(s, y) for y in YEARS for s in SETS]): print(*r, flush=True)
