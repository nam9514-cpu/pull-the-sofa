#!/usr/bin/env python3
"""films_raw.json + 손으로 확인한 비율 → data/films.json, data/stats.json

이름만 같은 다른 영화로 이어질 수 있어 겹치는 이름은 사람이 보고 DROP 에 적었다.
아직 집에서 볼 수 없는 2026년 이후 영화와, 장면마다 비율이 바뀌는 영화도 뺀다.
"""
import json, pathlib, re, collections

HERE = pathlib.Path(__file__).parent
RATIO = {"Academy ratio": 1.375, "4:3": 4 / 3, "16:9": 16 / 9, "19:16": 19 / 16, "2:1": 2.0}
DROP = {"괴물", "링", "City on Fire", "언더독", "더 길티 (콘텐츠)", "비밀의 화원 (애니메이션 영화)", "혹성탈출",
        "The Cat in the Hat (애니메이션 영화)", "룩백", "Diary of a Chambermaid", "와일드 씽 (코미디 영화)", "더 씽",
        "너의 췌장을 먹고 싶어", "2001: 스페이스 오디세이", "Icarus", "The Hunt", "달콤한 인생 (영화)", "The Wizard of Oz"}
# 손으로 찾은 비율의 이름 → AI 답에 나온 이름의 앞부분
ALIAS = {"매트릭스": "The Matrix", "세 얼간이": "3 Idiots", "2001 스페이스 오디세이": "2001: 스페이스", "패왕별희": "〈패왕별희", "러브레터": "러브레터 (1995", "너의 이름은.": "너의 이름은. (2016", "토이 스토리": "토이 스토리 (영화)"}
PAT = {"화면비": r"화면비|종횡비|시네마스코프|와이드스크린|\d\.\d{2} ?: ?1", "큰 화면": r"큰 화면|대화면|대형 화면|큰 스크린",
       "TV 크기·거리": r"\d+ ?인치|시청 거리|TV 크기|소파"}


def ratio(label):
    m = re.fullmatch(r"([\d.]+):1", label)
    return RATIO.get(label) or (float(m.group(1)) if m else None)


def slugify(en, qid, year):
    s = re.sub(r"[^a-z0-9]+", "-", (en or "").lower()).strip("-")
    return f"{s}-{year}" if len(s) > 1 else qid.lower()


raw = json.loads((HERE / "data/films_raw.json").read_text())
films = {}


def add(x, r, src, year, title, key, en):
    f = films.setdefault(key, dict(title=title, year=year, ratio=round(r, 3), source=src, hits=set(), gr=x['slug'], slug=slugify(en, key, year)))
    for h in x["hits"]:
        f["hits"].add(tuple(h))


for x in raw:
    w = x["wd"]
    if not w or x["name"] in DROP or len(w["ratios"]) != 1 or not w["year"] or w["year"] >= 2026:
        continue
    r = ratio(w["ratios"][0])
    if r:
        add(x, r, f"https://www.wikidata.org/wiki/{x['qid']}", w["year"], w["ko"] or x["name"], x["qid"], w["en"])
extra = HERE / "data/ratio_extra.json"
miss = []
for e in json.loads(extra.read_text()) if extra.exists() else []:
    pre = ALIAS.get(e["name"], e["name"])
    hit = [x for x in raw if x["name"] == pre or (e["name"] in ALIAS and x["name"].startswith(pre)) or x["name"].startswith(e["name"] + " (")]
    if not hit:
        miss.append(e["name"]); continue
    for x in hit:
        w = x["wd"] or {}
        same = w.get("year") and abs(w["year"] - e["year"]) <= 1
        key = x["qid"] if same else "x-" + str(abs(e["year"])) + "-" + format(sum(map(ord, e["name"])), "x")
        add(x, e["ratio"], e["source_url"], e["year"], e["name"], key, w.get("en") if same else None)

qs = {}
answers, talk, ex = 0, collections.Counter(), []
for p in sorted((HERE / "cache").glob("q-*.json")):
    d = json.loads(p.read_text())
    qs[d["question"]["slug"]] = dict(text=d["question"]["text"], week=d["week_start"])
    for a in d["responses"]:
        t = a.get("response_text") or ""
        if not t:
            continue
        answers += 1
        got = False
        for k, pat in PAT.items():
            m = re.search(pat, t)
            if m:
                talk[k] += 1; got = True
                ex.append((d["question"]["slug"], a["model_id"], k, t[max(0, m.start() - 35):m.end() + 35].replace("\n", " ")))
        talk["하나라도"] += got
names = {m["model_id"]: m["name"] for p in (HERE / "cache").glob("q-*.json") for m in json.loads(p.read_text())["models"]}
out = sorted(films.values(), key=lambda f: (-len(f["hits"]), f["title"]))
for f in out:
    byq = collections.defaultdict(list)
    for q, m in sorted(f.pop("hits")):
        byq[q].append(names.get(m, m))
    f["said"] = byq; f["n"] = sum(map(len, byq.values()))
assert len({f["slug"] for f in out}) == len(out), "주소가 겹친다"
TV = 16 / 9
for q, info in qs.items():  # 이 질문에 나온 영화들의 평균 자리(평소 거리의 몇 배)
    r = [min(1, TV / f["ratio"]) for f in out if q in f["said"]]
    info.update(films=len(r), frac=round(sum(r) / len(r), 4) if r else None)
(HERE / "data/films.json").write_text(json.dumps(dict(films=out, questions=qs), ensure_ascii=False, indent=1))
stats = dict(films=len(out), wide=sum(f["ratio"] >= 2.2 for f in out), flat=sum(1.8 < f["ratio"] < 2.2 for f in out), exact=sum(1.7 < f["ratio"] <= 1.8 for f in out),
             tall=sum(f["ratio"] <= 1.7 for f in out), questions=len(qs), answers=answers, talk=dict(talk), weeks=sorted({q["week"] for q in qs.values()}))
(HERE / "data/stats.json").write_text(json.dumps(stats, ensure_ascii=False, indent=1))
print(stats); print("붙일 이름 없음:", miss)
for e in ex: print(e)
