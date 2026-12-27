#!/usr/bin/env python3
"""GenRank API 수집기 — 영화 질문의 답을 주 단위로 저장하고 다시 쓴다.

여러 질문을 한 번에 받아도 질문 수만큼 한도에서 빠진다(문서의 quota 규칙).
키는 GENRANK_API_KEY 환경변수, 없으면 macOS 키체인(genrank-api). 화면에 찍지 않는다.

사용: python3 collect.py [최대 질문 수]
"""
import json, os, pathlib, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

BASE = "https://www.genrank.com/api/v2"
CACHE = pathlib.Path(__file__).parent / "cache"


def api_key():
    key = os.environ.get("GENRANK_API_KEY")
    if key:
        return key
    r = subprocess.run(["security", "find-generic-password", "-s", "genrank-api", "-w"], capture_output=True, text=True)
    if r.returncode:
        sys.exit("API 키가 없습니다. GENRANK_API_KEY 를 넣어 주세요.")
    return r.stdout.strip()


def get(path):
    req = urllib.request.Request(BASE + path, headers={"Authorization": "Bearer " + api_key(), "User-Agent": "genrank-contest-client"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as err:
        sys.exit(f"HTTP {err.code}: {err.read().decode()[:300]}")


def main(limit):
    CACHE.mkdir(exist_ok=True)
    qfile = CACHE / "questions.json"
    if not qfile.exists():
        qfile.write_text(json.dumps(get("/categories/content-film/questions?language=ko&limit=100"), ensure_ascii=False))
    slugs = [q["slug"] for q in json.loads(qfile.read_text())["questions"]]
    todo = [s for s in slugs if not (CACHE / f"q-{s}.json").exists()][:limit]
    for i in range(0, len(todo), 20):
        part = todo[i:i + 20]
        body = get("/questions/results?language=ko&slugs=" + urllib.parse.quote(",".join(part), safe=","))
        for r in body["results"]:
            (CACHE / f"q-{r['question']['slug']}.json").write_text(json.dumps(r, ensure_ascii=False))
        time.sleep(7)
    have = sum((CACHE / f"q-{s}.json").exists() for s in slugs)
    print(f"질문 {len(slugs)}개 중 {have}개 저장됨")


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 100)
