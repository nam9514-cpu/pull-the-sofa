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

## 화면이 자료를 못 받을 때

영화 목록(`films.json`)이 늦거나 실패하면 고르기 창에 안내와 「다시 불러오기」가 나옵니다. 검은 띠 모양으로 고르는 계산은 목록 없이도 됩니다.

## 쓰는 자료

- GenRank API: `GET /categories/content-film/questions`, `GET /questions/results`. 응답은 `cache/` 에 저장하고 키와 함께 저장소에 넣지 않습니다. 방문자 화면은 API를 부르지 않습니다.
- 화면비: 위키데이터 P2061(CC0), 없는 영화는 `data/ratio_extra.json` 에 출처와 함께 적었습니다.

## AI 도구

코드, 화면, 문장은 Claude(Claude Code)로 만들었습니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr)
