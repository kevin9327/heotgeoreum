# 중계 서버

GenRank API 키를 서버 환경변수(`GENRANK_API_KEY`)에만 두고 `https://www.genrank.com/api/v2`를 대신 부르는 Next.js 코드입니다.
[opencheck-genrank](https://github.com/kevin9327/opencheck-genrank)에 배포된 코드에서 헛걸음이 쓰는 두 경로와 그 의존 파일을 옮겼습니다. 화면과 빌드 설정은 원래 저장소에 있습니다.

- `src/lib/genrank-client.ts`: 실제 API 호출, 한도와 캐시 처리
- `src/app/api/genrank/catalog/route.ts`: 지역·업종 목록과 최근 주
- `src/app/api/genrank/compare/route.ts`: 지역 두 곳의 추천 가게와 AI 답변
