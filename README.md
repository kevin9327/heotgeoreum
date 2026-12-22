# 헛걸음

**AI가 알려준 그 집, 지금도 하나요?** https://kevin9327.github.io/heotgeoreum/

AI가 추천한 식당과 카페를 붙여 넣으면, 전국 인허가 대장에서 그 자리가 폐업했는지 찾아 줍니다.
2026년 12월 20일 주간에 AI 8종이 75개 지역에서 추천하고 대장에서 이름이 확인된 8,788곳 가운데 **98곳이 그 자리에서 이미 폐업**했습니다. 한 AI는 2024년 11월에 닫은 카페를 두고 "매일 11:00~22:00에 영업해요"라고 답했습니다.

## 어떻게 확인하나

1. GenRank API에서 지역별 AI 추천 가게와 AI 답변 원문을 받습니다.
2. 행정안전부 지방행정 인허가 대장(일반음식점, 휴게음식점, 제과점영업) 304만 건과 대조합니다.
3. 멀쩡한 가게를 폐업으로 찍는 것을 가장 큰 실수로 봅니다. 아래 가운데 하나라도 걸리면 폐업이라고 하지 않고 "전화로 확인"으로 둡니다.
   - 같은 이름의 다른 지점이 영업 중이거나, 같은 주소에 비슷한 이름의 가게가 있을 때
   - 폐업 무렵(120일 전~45일 뒤) 같은 자리에 새 인허가가 났을 때. 명의만 바뀐 경우가 많습니다
   - 2023년 이전 폐업 기록, 전국에 12곳이 넘는 흔한 상호, 두 글자 이하 상호

판정 규칙은 [`scripts/judge.py`](scripts/judge.py)에 있습니다.

## 사용한 GenRank API

기준 주소는 `https://www.genrank.com/api/v2`이고, 부르는 코드는 두 곳에 있습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `/regions?language=ko` | 75개 지역과 지역마다 집계가 있는 업종 |
| `/runs?scope=regional` | 가장 최근에 끝난 주간 집계 |
| `/questions/{업종}--{지역}/results` | 식당(`places-dining`)과 카페(`places-cafes`)의 추천 가게, 순위, 최근 4주 등장 횟수, AI별 답변 원문 |

- **직접 호출**: [`scripts/genrank.py`](scripts/genrank.py). 환경변수 `GENRANK_API_KEY`가 있으면 씁니다. 지역·업종마다 한 번씩, 한 주에 약 150번 부릅니다.
- **중계 서버**: [`relay/`](relay). 키를 서버 환경변수에만 두고 GenRank API를 대신 부르는 Next.js 코드입니다. 실제 호출은 [`relay/src/lib/genrank-client.ts`](relay/src/lib/genrank-client.ts)에 있습니다. [opencheck-genrank](https://github.com/kevin9327/opencheck-genrank)에서 이 프로젝트가 쓰는 부분을 그대로 옮긴 것이고, 지금 사이트의 자료는 이 서버로 받았습니다.
- 두 방식이 같은 순위를 내는지 150개 지역·업종, 가게 13,412건으로 대조했고 다른 곳은 없었습니다.
- API 키는 이 저장소와 브라우저 어디에도 없습니다.
- 방문자가 사이트를 열 때는 GenRank API를 부르지 않습니다. 주 1회 받아 정적 파일로 만들어 둡니다.
- 전체 순위를 다시 배포하지 않습니다. 지역 페이지에는 영업 중인 상위 12곳까지만 싣고, 모든 가게 옆에 GenRank.com 원문 링크를 답니다.

## 매주 갱신

[`weekly.yml`](.github/workflows/weekly.yml)이 월요일 아침에 새 주간 집계를 받아 다시 판정하고 배포합니다. 수집이 실패하면 지난주 사이트가 그대로 남고, 하루 호출 한도로 멈추면 다음 실행이 받은 데까지 이어받습니다.
인허가 대장은 자동으로 받을 수 없어, 내려받은 파일을 [`registry` 릴리스](https://github.com/kevin9327/heotgeoreum/releases/tag/registry)에 올려 갱신합니다. 사이트 아래쪽에 대장 기준일을 적어 둡니다.

## AI 앱에서 바로 보내기

- **휴대폰**: 홈 화면에 설치하면 공유 목록에 헛걸음이 생깁니다(웹 앱 `share_target`, 안드로이드 크롬). AI 답변 글을 선택해 공유하면 바로 확인합니다. 받은 글은 [`src/sw.js`](src/sw.js)가 기기 안에서 처리하고 서버로 보내지 않습니다.
- **컴퓨터**: 즐겨찾기 버튼을 끌어다 두고, AI 대화창에서 답변을 선택한 뒤 누릅니다.

## 지금 그 주소에 있는 가게

폐업한 가게의 도로명과 건물 번호가 똑같고, 층이나 호수가 어긋나지 않으며, 폐업 뒤에 인허가가 난 가게만 "지금 그 주소"로 보여 줍니다. 같은 건물의 다른 층이면 보여 주지 않습니다.

## 브라우저에서 하는 일

붙여 넣은 글은 서버로 보내지 않습니다. 가게 이름을 뽑아 이름 앞 세 글자로 2,048개 조각 가운데 필요한 것만 받아 대조합니다(조각당 평균 38KB). 빈 입력, 지역을 못 찾은 경우, 전국에 같은 이름이 많은 경우, 통신 실패를 각각 다르게 안내합니다.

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
