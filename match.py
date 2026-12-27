#!/usr/bin/env python3
"""AI 답에 나온 영화 이름을 위키데이터의 영화와 이어 화면비(P2061)를 가져온다 → data/films_raw.json"""
import collections, json, pathlib, re, time, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).parent
UA = {"User-Agent": "sofa-aspect-ratio/0.1 (contest project)"}


def fetch(url, data=None):
    for n in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=data, headers={**UA, "Accept": "application/json"}), timeout=55) as r:
                return json.load(r)
        except Exception as err:
            if n == 3:
                raise
            time.sleep(20 * (n + 1))


def names():
    c = collections.defaultdict(set)
    for f in sorted((HERE / "cache").glob("q-*.json")):
        d = json.loads(f.read_text())
        for r in d["responses"]:
            for x in r["entities"]:
                c[(x["id"], x["slug"], x["name"])].add((d["question"]["slug"], r["model_id"]))
    return c


def clean(n):
    year = re.search(r"(19|20)\d\d", n)
    inner = re.sub(r"\(.*?\)|（.*?）", "", n)
    return re.sub(r"[〈〉《》<>「」]", "", inner).strip(), int(year.group()) if year else None


def by_label(terms):
    """이름 묶음 → {이름: [Q번호]} (한 번에 120개, 요청 사이 2초)"""
    out = collections.defaultdict(list)
    for i in range(0, len(terms), 120):
        vals = " ".join(json.dumps(t, ensure_ascii=False) + "@" + lang for t in terms[i:i + 120] for lang in ("ko", "en"))
        q = f"SELECT DISTINCT ?l ?f WHERE {{ VALUES ?l {{ {vals} }} ?f rdfs:label|skos:altLabel ?l ; wdt:P31/wdt:P279* wd:Q11424 . }}"
        for b in fetch("https://query.wikidata.org/sparql", urllib.parse.urlencode({"query": q}).encode())["results"]["bindings"]:
            out[b["l"]["value"]].append(b["f"]["value"].rsplit("/", 1)[1])
        time.sleep(2)
    return out


def main():
    c = names()
    terms = sorted({clean(k[2])[0] for k in c})
    cachef = HERE / "cache" / "wd-label.json"
    found = json.loads(cachef.read_text()) if cachef.exists() else {}
    todo = [t for t in terms if t not in found]
    got = by_label(todo)
    found.update({t: sorted(set(got.get(t, []))) for t in todo})
    cachef.write_text(json.dumps(found, ensure_ascii=False))
    allids = sorted({i for t in terms for i in found[t]})
    info = {}
    for i in range(0, len(allids), 250):
        vals = " ".join("wd:" + x for x in allids[i:i + 250])
        q = f"""SELECT ?f ?ko ?en ?links (MIN(YEAR(?d)) AS ?y) (MAX(?dur) AS ?min) (GROUP_CONCAT(DISTINCT ?rl;separator="|") AS ?rs) (GROUP_CONCAT(DISTINCT ?dl;separator="|") AS ?dirs) WHERE {{
VALUES ?f {{ {vals} }} ?f wdt:P31/wdt:P279* wd:Q11424 ; wikibase:sitelinks ?links.
OPTIONAL{{?f rdfs:label ?ko FILTER(lang(?ko)="ko")}} OPTIONAL{{?f rdfs:label ?en FILTER(lang(?en)="en")}}
OPTIONAL{{?f wdt:P577 ?d}} OPTIONAL{{?f wdt:P2047 ?dur}} OPTIONAL{{?f wdt:P2061 ?r. ?r rdfs:label ?rl FILTER(lang(?rl)="en")}}
OPTIONAL{{?f wdt:P57 ?di. ?di rdfs:label ?dl FILTER(lang(?dl)="ko")}} }} GROUP BY ?f ?ko ?en ?links"""
        for b in fetch("https://query.wikidata.org/sparql", urllib.parse.urlencode({"query": q}).encode())["results"]["bindings"]:
            g = lambda k: b.get(k, {}).get("value")
            info[g("f").rsplit("/", 1)[1]] = dict(ko=g("ko"), en=g("en"), links=int(g("links")), year=int(g("y")) if g("y") else None, minutes=float(g("min")) if g("min") else None, ratios=[x for x in (g("rs") or "").split("|") if x], dirs=g("dirs"))
    out = []
    for (eid, slug, name), hits in c.items():
        t, year = clean(name)
        cand = [(i, info[i]) for i in found[t] if i in info]
        if year:
            cand = [x for x in cand if x[1]["year"] and abs(x[1]["year"] - year) <= 1] or []
        cand.sort(key=lambda x: -x[1]["links"])
        out.append(dict(id=eid, slug=slug, name=name, n=len(hits), hits=sorted(hits), questions=sorted({h[0] for h in hits}), models=sorted({h[1] for h in hits}),
                        qid=cand[0][0] if cand else None, wd=cand[0][1] if cand else None, others=[(i, w["ko"], w["year"], w["links"]) for i, w in cand[1:4]]))
    out.sort(key=lambda x: -x["n"])
    (HERE / "data" / "films_raw.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    m = [x for x in out if x["wd"]]
    print(len(out), "이름 /", len(m), "이어짐 /", sum(bool(x["wd"]["ratios"]) for x in m), "화면비 있음")


main()
