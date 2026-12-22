# 헛걸음

**이 AI 맛집 추천, 몇 년 전 동네일까?** https://kevin9327.github.io/heotgeoreum/

AI가 추천한 식당과 카페를 붙여 넣으면 전국 인허가 대장에서 문 닫은 집을 찾아, **그 답이 몇 년 전 동네를 말하는지** 알려 줍니다. 나가기 직전에 여는 서비스입니다.
2026년 12월 20일 주간에 AI 8종이 75개 지역에서 추천하고 대장에서 이름이 확인된 8,788곳 가운데 **98곳이 그 자리에서 이미 폐업**했습니다. 한 AI는 2024년 11월에 닫은 카페를 두고 "매일 11:00~22:00에 영업해요"라고 답했습니다.

## AI마다 동네 기억이 다릅니다

GenRank의 AI별 추천을 인허가 대장과 대조하면, 어느 AI가 문 닫은 집을 아직 기억하고 어느 AI가 새로 생긴 집을 벌써 아는지 셀 수 있습니다. 계산은 [`src/memory.mjs`](src/memory.mjs)에 있고, 결과는 [AI의 동네 기억](https://kevin9327.github.io/heotgeoreum/ai/)에서 볼 수 있습니다.

| AI | 확인된 가게 | 폐업 | 1,000곳 가운데 | 최근 1년에 문 연 집 |
|---|---|---|---|---|
| 네이버 AI 브리핑 | 2,012 | 1 | 0.5 | 11.2% |
| 네이버 AI 탭 | 1,942 | 2 | 1.0 | 14.2% |
| 구글 AI 개요 | 1,760 | 11 | 6.2 | 3.1% |
| ChatGPT (GPT-6 Luna) | 1,231 | 10 | 8.1 | 2.8% |
| 구글 AI 모드 | 307 | 3 | 9.8 | 2.6% |
| Gemini (3.5 Flash-Lite) | 1,596 | 24 | 15.0 | 2.1% |
| Claude (Haiku 5.5) | 2,682 | 52 | 19.4 | 1.9% |
| Copilot | 281 | 12 | 42.7 | 0.8% |

2026년 12월 20일 주간 기준입니다. 전국에서 영업 중인 식당과 카페는 7.9%가 최근 1년에 문을 열었습니다. 네이버 AI만 이보다 새 집을 많이 추천합니다.

## 붙여 넣은 답에 GenRank를 붙입니다

확인한 가게마다 GenRank API에서 받은 이번 주 집계를 찾아 "이번 주에도 추천한 AI: Claude, ChatGPT, GenRank.com 카페 4위"처럼 보여 줍니다. 문 닫은 집을 어느 AI가 아직도 추천하는지 그 자리에서 알 수 있습니다. 코드는 [`src/said.mjs`](src/said.mjs)입니다.

## 다시 올 이유

주말에 갈 집을 AI에게 물어본 사람이 나서기 직전에 엽니다. 첫 화면에는 최근 30일 사이 셔터 내린 추천 맛집 수가 있고, '지켜보기'를 누른 집이 있으면 그 자리가 내 목록의 변화로 바뀝니다. 새 답을 받을 때마다 다시 확인합니다.

## 이 답의 나이

붙여 넣은 답에도 같은 방법을 씁니다. 답에 든 폐업 가게가 언제 닫았는지 보고 "이 답에는 2년 전 동네가 있습니다"처럼 **이 답의 나이**를 알려 줍니다.

## 어떻게 확인하나

1. GenRank API에서 지역별 AI 추천 가게와 AI 답변 원문을 받습니다.
2. 행정안전부 지방행정 인허가 대장(일반음식점, 휴게음식점, 제과점영업) 304만 건과 대조합니다.
3. 멀쩡한 가게를 폐업으로 찍는 것을 가장 큰 실수로 봅니다. 아래 가운데 하나라도 걸리면 폐업이라고 하지 않고 "전화로 확인"으로 둡니다.
   - 같은 이름의 다른 지점이 영업 중이거나, 같은 주소에 비슷한 이름의 가게가 있을 때
   - 폐업 무렵(120일 전~45일 뒤) 같은 자리에 새 인허가가 났을 때. 명의만 바뀐 경우가 많습니다
   - 2023년 이전 폐업 기록, 전국에 12곳이 넘는 흔한 상호, 두 글자 이하 상호

판정 규칙은 [`scripts/judge.py`](scripts/judge.py)에 있습니다.

## 사용한 GenRank API

기준 주소는 `https://www.genrank.com/api/v2`입니다.

| 경로 | 쓰는 곳 |
|---|---|
| `/regions?language=ko` | 75개 지역과 지역마다 집계가 있는 업종 |
| `/runs?scope=regional` | 가장 최근에 끝난 주간 집계 |
| `/questions/{업종}--{지역}/results` | 식당(`places-dining`)과 카페(`places-cafes`)의 추천 가게, 순위, 최근 4주 등장 횟수, AI별 답변 원문 |

- **직접 호출**: [`scripts/genrank.py`](scripts/genrank.py). 환경변수 `GENRANK_API_KEY`가 있으면 씁니다. 지역·업종마다 한 번씩, 한 주에 약 150번 부릅니다.
- **중계 서버**: 키가 없을 때는 키를 서버 환경변수에만 둔 [opencheck-genrank](https://github.com/kevin9327/opencheck-genrank)를 거칩니다. 실제 호출 코드는 [`genrank-client.ts`](https://github.com/kevin9327/opencheck-genrank/blob/main/src/lib/genrank-client.ts)입니다. 지금 사이트의 자료는 이 서버로 받았습니다.
- 두 방식이 같은 순위를 내는지 150개 지역·업종, 가게 13,412건으로 대조했고 다른 곳은 없었습니다.
- API 키는 이 저장소와 브라우저 어디에도 없습니다.
- 방문자가 사이트를 열 때는 GenRank API를 부르지 않습니다. 주 1회 받아 정적 파일로 만들어 둡니다.
- 전체 순위를 다시 배포하지 않습니다. 지역 페이지에는 영업 중인 상위 12곳까지만 싣고, 모든 가게 옆에 GenRank.com 원문 링크를 답니다.

## 매주 갱신

[`weekly.yml`](.github/workflows/weekly.yml)이 월요일 아침에 새 주간 집계를 받아 다시 판정하고 배포합니다. 수집이 실패하면 지난주 사이트가 그대로 남고, 하루 호출 한도로 멈추면 다음 실행이 받은 데까지 이어받습니다.
인허가 대장은 자동으로 받을 수 없어, 내려받은 파일을 [`registry` 릴리스](https://github.com/kevin9327/heotgeoreum/releases/tag/registry)에 올려 갱신합니다. 사이트 아래쪽에 대장 기준일을 적어 둡니다.

## 따로 열리는 주소

[`build.mjs`](build.mjs)가 정적 페이지 455개를 만듭니다. 본문은 첫 HTML에 들어 있고, 페이지마다 제목, 설명, 공유 그림을 [`src/head.mjs`](src/head.mjs)가 따로 넣습니다. 폐업한 가게마다 공유 그림도 따로 있습니다.

| 주소 | 내용 |
|---|---|
| [`/r/{지역}/`](https://kevin9327.github.io/heotgeoreum/r/seoul-seongdong/) | 75개 지역: 셔터 내린 집, 지금 영업 중인 집 |
| [`/s/{가게}/`](https://kevin9327.github.io/heotgeoreum/s/%EC%9A%B8%ED%8A%B8%EB%9D%BC-%EB%A7%88%EB%A6%B0-jeju/) | 가게마다: 폐업일, 영업 기간, 추천한 AI와 그 말, 대신 갈 집 |
| [`/ai/{AI}/`](https://kevin9327.github.io/heotgeoreum/ai/claude-haiku-5-5/) | AI 8종마다: 추천한 폐업 가게와 새 집 비율 |
| [`/week/`](https://kevin9327.github.io/heotgeoreum/week/) | 이번 주에 AI가 추천한 폐업 가게 98곳 |
| [`/how/`](https://kevin9327.github.io/heotgeoreum/how/) | 판정 방법과 한계 |

가게 이름과 순위 옆에는 그 가게의 GenRank.com 페이지(`/ko-kr/e/{가게}`)로, 지역 목록 끝에는 그 지역·업종 순위(`/ko-kr/c/{업종}/r/{지역}`)로 가는 링크를 답니다.

## 확인한 다음

- **AI에게 되묻기**: 문 닫은 집과 폐업일을 적은 글을 만들어 줍니다. 복사해 AI 대화창에 붙여 넣으면 문 닫은 곳을 빼고 다시 추천해 달라고 할 수 있습니다.
- **대신 갈 집**: 같은 지역에서 AI가 꼽았고 대장에 영업 중인 집을 지도 길 찾기와 함께 보여 줍니다.
- **지켜보기**: 나중에 갈 집을 넣어 두면 다시 올 때마다 그사이 문을 닫았는지 확인합니다.

## 휴대폰 화면

가게를 카드가 아니라 거리에 늘어선 상점으로 그렸습니다. 간판에는 여섯 가지 간판 글꼴을 쓰고, 폐업한 집은 셔터가 내려가며 폐업일을 적은 종이가 붙습니다. 그림은 모두 [`src/shop.mjs`](src/shop.mjs)의 SVG와 CSS입니다. 390px 폭에서 가로로 넘치지 않고, 입력 칸과 확인 버튼이 첫 화면에 다 들어오며, 메뉴와 단추는 44px 높이로 누를 수 있습니다. 움직임 줄이기를 켜면 셔터 움직임을 끕니다. 휴대폰 배치는 [`src/phone.css`](src/phone.css)에, 공통 스타일은 [`src/style.css`](src/style.css)에 있습니다.

## 화면에서 알려 주는 상황

| 상황 | 안내 |
|---|---|
| 빈 입력 | AI가 한 답이나 가게 이름을 먼저 넣어 주세요 |
| 찾는 중 | 인허가 대장에서 찾고 있습니다 |
| 가게 이름을 못 골랐을 때 | 이름만 한 줄에 하나씩 넣어 보세요 |
| 지역을 모를 때 | 지역을 고르면 더 정확합니다 |
| 자료를 못 받았을 때 | 색인을 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요 |

## AI 앱에서 바로 보내기

- **휴대폰**: 홈 화면에 설치하면 공유 목록에 헛걸음이 생깁니다(웹 앱 `share_target`, 안드로이드 크롬). AI 답변 글을 선택해 공유하면 바로 확인합니다. 받은 글은 [`src/sw.js`](src/sw.js)가 기기 안에서 처리하고 서버로 보내지 않습니다.
- **컴퓨터**: 즐겨찾기 버튼을 끌어다 두고, AI 대화창에서 답변을 선택한 뒤 누릅니다.

## 지금 그 주소에 있는 가게

폐업한 가게의 도로명과 건물 번호가 똑같고, 층이나 호수가 어긋나지 않으며, 폐업 뒤에 인허가가 난 가게만 "지금 그 주소"로 보여 줍니다. 같은 건물의 다른 층이면 보여 주지 않습니다.

## 브라우저에서 하는 일

붙여 넣은 글은 서버로 보내지 않습니다. 가게 이름을 뽑아 이름 앞 세 글자로 2,048개 조각 가운데 필요한 것만 받아 대조합니다(조각당 평균 38KB).

## 직접 돌리기

```bash
gh release download registry -R kevin9327/heotgeoreum -p registry.csv.gz -D work
python3 scripts/registry.py work
GENRANK_API_KEY=<내 키> python3 scripts/collect.py work
python3 scripts/judge.py work data/verdict.json
python3 scripts/index_national.py work data/n
python3 scripts/prepare.py work
node build.mjs && node scripts/test_engine.mjs
```

## 한계

- 휴업, 임시휴무, 영업시간은 대장에 없습니다.
- 간판과 등록 상호가 다르면 찾지 못합니다. 이때는 "대장에 없음"이라고만 적습니다.
- 잘못된 판정은 [이슈](https://github.com/kevin9327/heotgeoreum/issues)로 알려 주세요.

## 출처

- AI 추천 순위와 답변: [GenRank.com](https://www.genrank.com/ko-kr)
- 영업·폐업 정보: 행정안전부 지방행정 인허가데이터([공공데이터포털](https://www.data.go.kr))
- 글꼴: Black Han Sans, IBM Plex Sans KR 등 (SIL Open Font License)
- 제작 도구: Claude Code
