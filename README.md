# 소파를 당기세요

영화를 틀면 위아래에 생기는 검은 띠만큼 그림이 작아집니다. 영화와 TV 크기, 소파 거리를 고르면 평소 보던 높이로 보이는 자리를 알려 줍니다.
**https://pull-the-sofa.pages.dev**

계산: 평소 거리 × (16÷9) ÷ 영화 화면비. 16:9보다 좁은 영화는 당기지 않습니다.

## 실행 (Python 3, 설치할 패키지 없음)

```bash
python3 build.py
python3 -m http.server 8766 --directory site
```

### 매주 자료 새로 받기

순위는 일요일마다 새 주로 바뀝니다. `GENRANK_API_KEY` 를 환경 변수에 넣고 한 주에 한 번 돌립니다.

```bash
python3 collect.py && python3 match.py && python3 films.py && python3 build.py
```

`collect.py` 는 이번 주에 이미 받은 질문은 다시 부르지 않고, 측정 주가 바뀐 질문은 앞 주 답을 `cache/old/` 에 남깁니다. 제목이 겹치는 영화는 눈으로 보고 `films.py` 의 `DROP` 에 적습니다.

공유 그림(`web/og/`)은 `node og.js <playwright-core 경로> <브라우저 경로>` 로 다시 그린 뒤 `build.py` 를 한 번 더 돌립니다.

## 안 될 때 보여 주는 것

| 상황 | 화면 | 코드 |
|---|---|---|
| 영화 목록이 2.5초 넘게 늦음 | "목록이 늦어지고 있습니다" 안내 | `web/films-load.js` 의 `FILMS_SLOW` |
| 인터넷 끊김, 12초 초과, 서버 오류, 빈 목록 | 네 가지를 다른 문장으로 알리고 「다시 불러오기」 | `web/films-load.js` 의 `FILMS_ERROR` |
| 전에 받은 목록이 있을 때 | 지난번 목록으로 계속 쓰게 함 | `web/films-load.js` 의 `loadFilms()` |
| 찾는 영화가 없음 | "목록에 없는 영화입니다"와 검은 띠 모양 고르기 | `web/app.js` 의 `fill()`, `build.py` 의 `DIALOG` |
| 좌석표 그림을 못 만듦 | 안내와 「문장만 복사」 | `web/app.js` 의 `$('#send').onclick` |
| 복사가 막힘 | 보낼 문장을 화면에 그대로 보여 줌 | `web/app.js` 의 `copy` |
| 없는 주소 | 다시 고르기와 많이 말한 영화 열 편 | `build.py` 의 `404/` |
| 자바스크립트가 꺼짐 | 영화별 페이지의 거리 표 안내 | `build.py` 의 `noscript` |

검은 띠 모양으로 고르는 계산은 영화 목록 없이도 됩니다.

## 휴대폰

`web/style.css` 에서 폭 600px 이하(단추와 표), 360px 이하(좁은 화면), 높이 480px 이하 가로 화면(글과 TV를 나란히), 손가락으로 누르는 기기(`pointer:coarse`, 누를 곳 넓히기), 노치(`safe-area-inset`)를 따로 다룹니다. 폭 320, 390, 768, 844, 1280px에서 옆으로 넘치지 않는 것을 확인했습니다.

## 계산 결과 가져다 쓰기

키 없이 열리는 JSON입니다. 만드는 곳은 `build.py` 의 `api` 부분입니다.

- `GET /api/films.json`: 영화 전체와 거리 배율
- `GET /api/film/parasite-2019.json`: 거리별 소파 자리, TV 크기별로 몇 인치처럼 보이는지, 이 영화를 말한 질문과 AI

## 쓰는 자료

- GenRank API: `GET /categories/content-film/questions`, `GET /questions/results`. 응답은 `cache/` 에 저장하고 키와 함께 저장소에 넣지 않습니다. 방문자 화면은 API를 부르지 않습니다.
- 화면비: 위키데이터 P2061(CC0), 없는 영화는 `data/ratio_extra.json` 에 출처와 함께 적었습니다.

## AI 도구

코드, 화면, 문장은 Claude(Claude Code)로 만들었습니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr)
