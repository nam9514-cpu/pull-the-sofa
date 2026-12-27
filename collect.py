#!/usr/bin/env python3
"""GenRank API 수집기 — 영화 질문의 답을 주 단위로 저장하고 다시 쓴다.

여러 질문을 한 번에 받아도 질문 수만큼 한도에서 빠진다(문서의 quota 규칙).
키는 GENRANK_API_KEY 환경변수, 없으면 macOS 키체인(genrank-api). 화면에 찍지 않는다.

받은 답은 cache/ 에 두고 다시 쓴다. 순위는 한 주에 한 번 바뀌므로 이번 주(일요일 시작) 전에 받은
질문만 다시 받고, 측정 주가 바뀌었으면 앞 주 답을 cache/old/ 에 남긴다. 매주 한 번 돌리면 된다.

사용: python3 collect.py [최대 질문 수]
"""
import datetime, json, os, pathlib, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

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


def fresh(path):
    """이번 주 일요일 0시 뒤에 받은 파일인가"""
    today = datetime.date.today()
    sunday = datetime.datetime.combine(today - datetime.timedelta(days=(today.weekday() + 1) % 7), datetime.time())
    return path.exists() and path.stat().st_mtime >= sunday.timestamp()


def main(limit):
    (CACHE / "old").mkdir(parents=True, exist_ok=True)
    qfile = CACHE / "questions.json"
    if not fresh(qfile):
        qfile.write_text(json.dumps(get("/categories/content-film/questions?language=ko&limit=100"), ensure_ascii=False))
    slugs = [q["slug"] for q in json.loads(qfile.read_text())["questions"]]
    todo = [s for s in slugs if not fresh(CACHE / f"q-{s}.json")][:limit]
    changed = 0
    for i in range(0, len(todo), 20):
        if i:
            time.sleep(41)  # 1분에 30질문
        body = get("/questions/results?language=ko&slugs=" + urllib.parse.quote(",".join(todo[i:i + 20]), safe=","))
        for r in body["results"]:
            f = CACHE / f"q-{r['question']['slug']}.json"
            if f.exists():
                old = json.loads(f.read_text())
                if old["week_start"] != r["week_start"]:
                    (CACHE / "old" / f"{f.stem}@{old['week_start']}.json").write_text(json.dumps(old, ensure_ascii=False))
                    changed += 1
            f.write_text(json.dumps(r, ensure_ascii=False))
    have = sum((CACHE / f"q-{s}.json").exists() for s in slugs)
    print(f"질문 {len(slugs)}개 중 {have}개 저장됨. 새로 받음 {len(todo)}, 측정 주가 바뀜 {changed}")


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 100)
