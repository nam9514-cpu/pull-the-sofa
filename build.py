#!/usr/bin/env python3
"""data/ → site/ 정적 페이지. 사용: python3 build.py"""
import html, json, math, os, pathlib, shutil, urllib.parse

HERE = pathlib.Path(__file__).parent
OUT = HERE / "site"
URL = os.environ.get("SITE_URL", "https://pull-the-sofa.pages.dev").rstrip("/")
D = json.loads((HERE / "data/films.json").read_text())
S = json.loads((HERE / "data/stats.json").read_text())
FILMS, QS = D["films"], D["questions"]
GR = "https://www.genrank.com/ko-kr/q/"
GE = "https://www.genrank.com/ko-kr/e/"
TV = 16 / 9
NAME = "소파를 당기세요"
e = html.escape
paths = []


def ge(f):
    return GE + urllib.parse.quote(f["gr"])


def pull(r, m):
    return round(m) - round(m * min(1, TV / r))


def look(r):
    if r < TV - .02:
        return f"양옆 {round((1 - r / TV) * 100)}%가 검정"
    p = round((1 - TV / r) * 100)
    return "TV에 꽉 참" if p < 2 else f"위아래 합쳐 {p}%가 검정"


def real(r, inch):
    w = inch * 2.54 * 16 / math.hypot(16, 9)
    pw = w if r >= TV else w / TV * r
    return round(math.hypot(pw, pw / r) / 2.54)


def like(r, inch):
    """당겨 앉은 자리에서 보이는 크기 = 평소 자리에 놓은 몇 인치 TV와 같은가"""
    return round(inch * max(1, r / TV))


def mini(r):
    return f'<span class="mini" style="--a:{min(1, r / TV) * 100:.0f}%;--b:{min(1, TV / r) * 100:.0f}%"><i></i></span>'


def film_list(films, root):
    return '<ul class="films">' + "".join(
        f'<li><a href="{root}film/{f["slug"]}/">{mini(f["ratio"])}<b>{e(f["title"])}</b><small>{look(f["ratio"]).replace("위아래 합쳐","위아래")}</small></a></li>' for f in films) + "</ul>"


SOFA = '<svg class="seat {c}" viewBox="0 0 92 62" aria-hidden="true"><path d="M16 54h5v7h-5zM76 54h5v7h-5z" fill="#3b2412"/><path d="M60 50L66 8q1-6 7-6h7q8 0 8 8v40z" fill="var(--sofa-dark)"/><path d="M4 38q0-6 6-6h20v20H7q-3 0-3-3z" fill="#efc265"/><path d="M12 31q0-9 9-9h44q9 0 9 9v24H12z" fill="var(--sofa)"/><path d="M20 31q0-2 2-2h42q2 0 2 2" fill="none" stroke="var(--sofa-dark)" stroke-width="2"/></svg>'
PIC = '<svg class="pic" viewBox="0 0 239 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="var(--s1)" d="M-80-60h400v220H-80z"/><circle cx="163" cy="46" r="17" fill="var(--s2)"/><path d="M-80 62l70-22 52 20 46-26 58 30 60-18 114 26v88H-80z" fill="var(--s3)"/><path d="M-80 78q160-22 400 2v80H-80z" fill="var(--s4)"/><path d="M83 80V58q0-3 3-3t3 3v22zM86 47a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM97 80V61q0-3 2.500-3t2.500 3v19zM99.500 51.500a3.300 3.300 0 1 1 0 6.600 3.300 3.300 0 0 1 0-6.600z" fill="#1d1414"/></svg>'


def shapes():
    """영화마다 작은 TV 하나. 꽉 차는 영화만 색이 다르다"""
    order = sorted(FILMS, key=lambda f: -f["ratio"])
    return "".join(mini(f["ratio"]).replace('class="mini"', 'class="mini full"') if abs(f["ratio"] - TV) < .02 else mini(f["ratio"]) for f in order)


def lane(frac, base=300):
    """바닥을 옆에서 본 띠: 평소 자리(점선)와 당긴 자리(소파)"""
    return f'<span class="lane" style="--f:{frac}"><i class="was"></i><i class="now"></i></span>'


def lanes(root):
    """영화가 8편 이상 이어진 질문을 많이 당기는 순서로"""
    qs = sorted((q for q in QS.items() if q[1]["films"] >= 8), key=lambda q: q[1]["frac"])
    keep = [qs[round(i * (len(qs) - 1) / 8)] for i in range(9)]
    rows = "".join(f'<li><a href="{root}q/{q}/"><b>{e(i["text"])}</b>{lane(i["frac"])}<span class="cm" data-frac="{i["frac"]}">{300 - round(300 * i["frac"])}cm</span></a>'
                   f'<small>영화 {i["films"]}편 평균, {i["week"]} 주. <a href="{GR}{q}">AI 답 원문</a></small></li>' for q, i in keep)
    return keep, f'<ul class="lanes">{rows}</ul>'


def source(f):
    q, ms = max(f["said"].items(), key=lambda x: len(x[1]))
    return (f'<p class="from">“<a href="{GR}{q}">{e(QS[q]["text"])}</a>”에 AI 서비스 {len(ms)}곳이 말한 영화입니다({QS[q]["week"]} 주). '
            f'<a href="{ge(f)}">GenRank.com에서 이 영화 보기</a></p>')


def room(f, h1, when=""):
    tvs = "".join(f"<option value={i}{' selected' if i == 65 else ''}>{i}인치</option>" for i in (32, 43, 50, 55, 65, 75, 85, 98))
    ms = "".join(f"<option value={i}{' selected' if i == 300 else ''}>{i}cm</option>" for i in range(150, 401, 25))
    return f"""<section class="room" data-title="{e(f['title'])}" data-ratio="{f['ratio']}" data-slug="{f['slug']}" data-look="{f['year'] % 5}">
<div class="in"><h1>{h1}</h1>{when}
<p class="set"><button type="button" id="film" aria-haspopup="dialog" aria-label="영화 바꾸기">{e(f['title'])}</button> 볼 거예요. <label>TV는 <select id="tv">{tvs}</select>,</label> <label>소파까지는 <select id="m">{ms}</select>.</label></p></div>
<div class="wall"><div class="tv">{PIC}</div><div class="usual"><span>평소 보던 높이</span></div></div>
<div class="floor"><div class="track"><svg class="standtv" viewBox="0 0 26 62" aria-hidden="true"><path d="M9 0h5v44H9z" fill="#0c1413"/><path d="M0 44h26v18H0z" fill="#3b2412"/></svg>
<input type="range" id="seat" step="1" aria-label="소파와 TV 사이 거리">{SOFA.format(c='ghost')}{SOFA.format(c='live')}<div class="dist"><span></span></div></div></div>
<div class="in say" aria-live="polite"><p class="pull">소파를 {pull(f['ratio'], 300)}cm 앞으로</p><p class="why">{look(f['ratio'])}</p>
<div class="do"><button type="button" class="main" id="auto">대신 당겨 주세요</button><button type="button" class="main" id="keep" hidden>볼 영화로 적어 두기</button><button type="button" class="plain" id="send" hidden>좌석표 만들어 보내기</button><a class="plain" id="where" href="https://www.justwatch.com/kr" rel="noopener">어디서 볼 수 있나 찾기</a></div>
{source(f)}
<p class="trouble" role="alert" hidden></p>
<noscript><p>자바스크립트가 꺼져 있어 소파를 끌 수 없습니다. 영화마다 페이지에 TV 거리별 표가 있습니다.</p></noscript></div></section>"""


DIALOG = """<dialog class="choose" aria-label="영화 고르기"><div class="pick"><div class="head"><label for="q">무슨 영화를 보세요?</label><button type="button" class="close">닫기</button></div>
<input id="q" type="search" autocomplete="off" placeholder="영화 제목"><p class="state" role="status">영화 목록을 불러오는 중입니다.</p><ul></ul>
<div class="shape"><p class="none" hidden>목록에 없는 영화입니다. 아래에서 고르세요.</p><p>목록에 없으면, 영화를 틀었을 때 TV가 어떤 모양인가요?</p>
<button type="button" data-r="2.39">위아래 검은 띠가 두껍다</button><button type="button" data-r="1.85">위아래에 가는 줄만 있다</button><button type="button" data-r="1.375">양옆이 검다</button></div></div></dialog>
<dialog class="ticket" aria-label="좌석표"><div class="pick"><div class="head"><b>우리 집 좌석표</b><button type="button" class="close">닫기</button></div>
<img alt="" width="1080" height="1350"><p class="tstate" role="status"></p><div class="do"><button type="button" class="main" id="share">보내기</button><a class="plain" id="save" download>그림 저장</a><button type="button" class="plain" id="copy">문장만 복사</button></div></div></dialog>"""


def page(path, title, desc, body, picker=False, og="og.png"):
    root = "../" * path.count("/") or "./"
    paths.append(path)
    head = f'<link rel="canonical" href="{URL}/{path}"><meta property="og:url" content="{URL}/{path}"><meta property="og:image" content="{URL}/{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">' if URL else ""
    js = f'<script src="{root}films-load.js"></script><script src="{root}app.js" data-root="{root}"></script>' if picker else ""
    target = OUT / path / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta property="og:type" content="website"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">{head}
<meta name="theme-color" content="#2c4a47"><link rel="icon" href="{root}icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=IBM+Plex+Sans+KR:wght@400;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="{root}style.css"></head><body data-root="{root}">
<nav class="top"><a href="{root}">{NAME}</a><a href="{root}about/">계산 방법과 자료</a></nav>
<main>{body}</main>
<footer><p>영화 목록 출처: <a href="https://www.genrank.com/ko-kr/c/content-film">GenRank.com 영화 카테고리</a>. 화면 비율은 영화마다 적은 출처를 따랐고, 스트리밍판이나 재편집판은 다를 수 있습니다.</p></footer>
{DIALOG if picker else ''}{js}</body></html>""")


def said(f, root):
    return '<ul class="said">' + "".join(
        f'<li><a href="{root}q/{q}/">{e(QS[q]["text"])}</a><small>{e(", ".join(ms))}가 이 영화를 말함. {QS[q]["week"]} 주 측정. <a href="{GR}{q}">GenRank.com에서 답 원문 보기</a></small></li>'
        for q, ms in f["said"].items()) + "</ul>"


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(HERE / "web", OUT)
    def top(f):
        q, ms = max(f["said"].items(), key=lambda x: len(x[1]))
        return dict(q=q, c=len(ms))
    (OUT / "films.json").write_text(json.dumps(dict(
        films=[dict(t=f["title"], y=f["year"], r=f["ratio"], s=f["slug"], g=f["gr"], **top(f)) for f in FILMS],
        questions={q: dict(t=i["text"], w=i["week"]) for q, i in QS.items()}), ensure_ascii=False, separators=(",", ":")))
    first = next(f for f in FILMS if f["title"] == "기생충")
    keep, lane_html = lanes("./")
    hi, lo = keep[0][1], keep[-1][1]
    cm = lambda i: 300 - round(300 * i["frac"])
    page("", f"{NAME}: 영화의 검은 띠만큼 당겨 앉는 자리", "영화를 틀었는데 TV보다 그림이 작아 보일 때. 오늘 볼 영화와 소파 거리를 고르면 몇 cm 당겨 앉으면 되는지 알려 줍니다.", room(first, "검은 띠만큼, 소파를 당기세요", '<p class="when">큰맘 먹고 산 TV로 주말 밤 ‘기생충’을 틀었는데, 위아래가 검게 비어 그림이 작아 보일 때.</p>') + f"""
<section class="text tonight" hidden></section>
<section class="text mine"></section>
<section class="text"><h2>AI가 말한 영화 {S['films']}편 중 TV를 꽉 채우는 영화는 {S['exact']}편</h2>
<p>작은 TV 하나가 영화 한 편입니다. {S['wide']}편은 화면 높이의 19~26%를 검은 띠로 남깁니다. 가는 줄만 남는 영화가 {S['flat']}편, 양옆이 검은 영화가 {S['tall']}편입니다.</p>
<div class="wallful" role="img" aria-label="영화 {S['films']}편이 TV에서 보이는 모양. 꽉 차는 영화는 {S['exact']}편입니다.">{shapes()}</div>
<p>그래서 TV를 키우는 대신 소파를 옮깁니다. <span class="inch">65</span>인치 TV로 ‘기생충’을 볼 때 소파를 <span data-frac="{TV / first['ratio']}">{pull(first['ratio'], 300)}cm</span> 당기면, 평소 자리에서 <strong><span class="like" data-r="{first['ratio']}">{like(first['ratio'], 65)}</span>인치 TV</strong>로 보는 것과 같은 크기입니다.</p></section>
<section class="text"><h2>무엇을 물었느냐에 소파 자리가 달려 있습니다</h2>
<p>AI에게 “{e(hi['text'])}”라고 물으면 평균 <strong>{cm(hi)}cm</strong>, “{e(lo['text'])}”라고 물으면 <strong>{cm(lo)}cm</strong>를 당겨야 합니다. 같은 거실인데 {cm(hi) / cm(lo):.0f}배 차이입니다. 정작 영화를 물은 AI 답 {S['answers']}개 가운데 화면 비율이나 앉을 자리를 말한 답은 없었습니다.</p>
<p class="note">평소 <span class="base">300cm</span>에서 볼 때. 점선이 평소 자리, 소파가 당긴 자리입니다.</p>
{lane_html}<p><a href="about/">어떻게 계산했는지 보기</a></p></section>
<section class="text tape"><h2>바닥에 테이프 두 줄만 붙여 두세요</h2>
<p>영화 {S['films']}편 중 {S['wide'] + S['flat']}편은 띠가 두껍거나 가늘거나 둘 중 하나입니다. 한 번 재서 표시해 두면 다음 영화부터는 줄자가 필요 없습니다.</p>
<dl><div class="thick"><dt>띠가 두꺼운 영화</dt><dd>TV에서 <b data-r="2.39">223cm</b></dd></div><div class="thin"><dt>띠가 가는 영화</dt><dd>TV에서 <b data-r="1.85">288cm</b></dd></div></dl></section>
<section class="text"><h2>AI가 말한 영화 {S['films']}편</h2><p>AI가 많이 말한 순서입니다. 작품의 순위가 아닙니다.</p>{film_list(FILMS, './')}</section>""", True)
    for f in FILMS:
        rows = "".join(f"<tr><th scope=row>{m}cm</th><td>{m - pull(f['ratio'], m)}cm</td><td>{pull(f['ratio'], m) or '그대로'}{'cm 앞으로' if pull(f['ratio'], m) else ''}</td></tr>" for m in (200, 250, 300, 350))
        sizes = "".join(f"<tr><th scope=row>{i}인치</th><td>{real(f['ratio'], i)}인치</td><td>{str(like(f['ratio'], i)) + '인치 TV처럼' if like(f['ratio'], i) > i else '그대로'}</td></tr>" for i in (43, 55, 65, 75, 85))
        page(f"film/{f['slug']}/", f"{f['title']} 볼 때 소파 자리, 화면비 {f['ratio']:.2f}:1", f"{f['title']}({f['year']})은 TV에서 {look(f['ratio'])}입니다. 평소 3m에서 본다면 소파를 {pull(f['ratio'], 300)}cm 당기면 됩니다.", room(f, f"{e(f['title'])} 볼 때 소파 자리") + f"""
<section class="text mine"></section>
<section class="text"><h2>거리마다 얼마나 당기나</h2><table><thead><tr><th>평소 거리</th><th>이 영화 볼 때</th><th>소파</th></tr></thead><tbody>{rows}</tbody></table></section>
<section class="text"><h2>검은 띠를 뺀 그림 크기</h2><table><thead><tr><th>우리 집 TV</th><th>이 영화 그림</th><th>소파를 당기면</th></tr></thead><tbody>{sizes}</tbody></table>
<p class="note">화면비 {f['ratio']:.2f}:1. <a href="{e(f['source'])}">비율 출처</a></p></section>
<section class="text"><h2>AI가 이 영화를 말한 질문</h2>{said(f, '../../')}</section>""", True, og=f"og/{f['slug']}.png")
    for q, info in QS.items():
        fs = [f for f in FILMS if q in f["said"]]
        if fs:
            page(f"q/{q}/", f"{info['text']} AI가 말한 영화와 TV 검은 띠", f"“{info['text']}”에 AI가 말한 영화 {len(fs)}편이 집 TV에서 어떤 모양으로 보이는지.", f"""<section class="text"><h1>{e(info['text'])}</h1>
<p class="big">소파를 평균 {300 - round(300 * info['frac'])}cm 앞으로</p>{lane(info['frac'])}
<p>평소 300cm에서 볼 때입니다. AI 서비스들이 이 질문에 말한 영화 중 화면 비율을 확인한 {len(fs)}편입니다. 누르면 우리 집 소파 자리가 나옵니다. {info['week']} 주 측정. <a href="{GR}{q}">GenRank.com에서 답 원문 보기</a></p></section><section class="text">{film_list(fs, '../../')}</section>""", og=f"og/q-{q}.png")
    ql = "".join(f'<li><a href="../q/{q}/">{e(i["text"])}</a></li>' for q, i in QS.items() if any(q in f["said"] for f in FILMS))
    page("about/", f"계산 방법과 자료: {NAME}", "소파 거리를 어떻게 계산했고, AI 답과 영화 화면 비율을 어디서 가져왔는지.", f"""<section class="text"><h1>계산 방법과 자료</h1>
<h2>왜 당기나</h2><p>TV는 가로 16, 세로 9입니다. 2.39:1로 찍은 영화를 틀면 폭은 꽉 차지만 높이는 74%만 씁니다.</p>
<p>거리를 74%로 줄이면 그림이 다시 평소 높이로 보입니다. 그래서 <strong>평소 거리 × (16÷9) ÷ 영화 비율</strong>이 앉을 자리입니다. 3m에서 보던 집이면 223cm, 77cm 앞입니다. TV 크기는 이 거리를 바꾸지 않습니다. 당긴 자리에서 보이는 크기는, 평소 자리에 TV 인치 × 영화 비율 ÷ (16÷9)짜리 TV를 놓은 것과 같습니다. 65인치라면 87인치입니다. 양옆이 검은 영화는 높이가 꽉 차므로 당기지 않습니다.</p></section>
<section class="text"><h2>AI 답에서 센 것</h2><p>GenRank.com이 AI 서비스들에게 물은 영화 질문 {S['questions']}개, 답 {S['answers']}개를 봤습니다. "화면비", "2.39:1", "인치", "시청 거리", "소파" 같은 말을 찾았고 나온 답은 {S['talk'].get('화면비', 0) + S['talk'].get('TV 크기·거리', 0)}개입니다. "큰 화면"은 {S['talk'].get('큰 화면', 0)}개 답에 있었는데 모두 극장 개봉작 이야기였습니다.</p>
<table><thead><tr><th>집 TV에서 보이는 모양</th><th>영화</th></tr></thead><tbody><tr><th scope=row>위아래 띠가 두껍다</th><td>{S['wide']}편</td></tr><tr><th scope=row>위아래 띠가 가늘다</th><td>{S['flat']}편</td></tr><tr><th scope=row>꽉 찬다</th><td>{S['exact']}편</td></tr><tr><th scope=row>양옆이 검다</th><td>{S['tall']}편</td></tr></tbody></table>
<p>질문별 평균은 그 질문의 답에 나온 영화 중 화면 비율을 확인한 영화만으로 냈습니다. 첫 화면에는 8편 이상 확인한 질문만 실었습니다. 확인하지 못한 영화가 섞이면 평균은 달라질 수 있습니다.</p>
<p class="note">질문마다 측정한 주가 다릅니다({S['weeks'][0]}~{S['weeks'][-1]}). 답은 한 주에 한 번 새로 받아 다시 계산합니다.</p></section>
<section class="text"><h2>계산 결과 가져다 쓰기</h2><p>영화별 자리를 JSON으로도 열어 둡니다. <a href="../api/films.json">전체 목록</a>, <a href="../api/film/parasite-2019.json">영화 한 편(기생충)</a>. 키는 필요 없습니다.</p></section>
<section class="text"><h2>뺀 영화</h2><p>화면 비율 출처를 찾지 못한 영화, 장면마다 비율이 바뀌는 영화, 같은 제목이 여럿이라 어느 영화인지 확실하지 않은 것, 2026년 이후 영화는 뺐습니다. 목록에 없는 영화는 TV에 보이는 검은 띠 모양을 고르면 계산됩니다.</p></section>
<section class="text"><h2>영화 질문</h2><ul class="said">{ql}</ul></section>""")
    # 없는 주소로 왔을 때 (Cloudflare Pages 가 404.html 을 보여 준다)
    page("404/", f"없는 페이지입니다: {NAME}", "주소가 바뀌었거나 목록에 없는 영화입니다.", f"""<section class="text"><h1>이 자리는 비어 있습니다</h1>
<p>주소가 바뀌었거나 아직 목록에 없는 영화입니다. 목록에 없어도 TV에 보이는 검은 띠 모양을 고르면 소파 자리를 계산할 수 있습니다.</p><p><a href="/">첫 화면에서 다시 고르기</a></p></section>
<section class="text"><h2>많이 말한 영화 열 편</h2>{film_list(FILMS[:10], '/')}</section>""")
    lost = (OUT / "404/index.html").read_text().replace('"../', '"/').replace(f'<link rel="canonical" href="{URL}/404/">', '<meta name="robots" content="noindex">')
    (OUT / "404.html").write_text(lost); shutil.rmtree(OUT / "404"); paths.remove("404/")
    # 다른 앱에서 그대로 쓸 수 있는 계산 결과
    api = OUT / "api"; (api / "film").mkdir(parents=True)
    dump = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False, indent=1))
    row = lambda f: dict(slug=f["slug"], title=f["title"], year=f["year"], ratio=f["ratio"], distance_factor=round(min(1, TV / f["ratio"]), 4), url=f"{URL}/film/{f['slug']}/")
    for f in FILMS:
        dump(api / "film" / f"{f['slug']}.json", dict(row(f), ratio_source=f["source"], seats=[dict(usual_cm=m, seat_cm=m - pull(f["ratio"], m), pull_cm=pull(f["ratio"], m)) for m in range(150, 401, 25)],
             looks_like_inch={i: like(f["ratio"], i) for i in (43, 55, 65, 75, 85)}, mentioned_in=[dict(question=QS[q]["text"], week=QS[q]["week"], models=ms, url=GR + q) for q, ms in f["said"].items()], credit="GenRank.com"))
    dump(api / "films.json", dict(formula="seat_cm = usual_cm * distance_factor", films=[row(f) for f in FILMS], credit="GenRank.com"))
    (OUT / "_headers").write_text("/api/*\n  Access-Control-Allow-Origin: *\n")
    if URL:
        (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{URL}/{p}</loc></url>" for p in paths) + "</urlset>")
        (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {URL}/sitemap.xml\n")
    print(len(paths), "쪽")


main()
