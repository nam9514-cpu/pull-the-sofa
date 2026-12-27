# 소파를 당기세요

영화를 틀면 위아래에 생기는 검은 띠만큼 그림이 작아집니다. 영화와 TV 크기, 소파 거리를 고르면 평소 보던 높이로 보이는 자리를 알려 줍니다.
**https://pull-the-sofa.pages.dev**

계산: 평소 거리 × (16÷9) ÷ 영화 화면비. 16:9보다 좁은 영화는 당기지 않습니다.

## 실행 (Python 3, 설치할 패키지 없음)

```bash
python3 build.py
python3 -m http.server 8766 --directory site
```

자료를 새로 받기: `GENRANK_API_KEY` 를 환경 변수에 넣고 `python3 collect.py && python3 match.py && python3 films.py && python3 build.py`

## 쓰는 자료

- GenRank API: `GET /categories/content-film/questions`, `GET /questions/results`. 응답은 `cache/` 에 저장하고 키와 함께 저장소에 넣지 않습니다. 방문자 화면은 API를 부르지 않습니다.
- 화면비: 위키데이터 P2061(CC0), 없는 영화는 `data/ratio_extra.json` 에 출처와 함께 적었습니다.

## AI 도구

코드, 화면, 문장은 Claude(Claude Code)로 만들었습니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr)
