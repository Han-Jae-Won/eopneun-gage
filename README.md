# 없는 가게 찾기

AI가 추천한 카페 10곳 가운데 폐업 신고된 곳을 60초 안에 골라내는 게임입니다. 정답은 행정안전부 인허가 기록으로 확인합니다.

## 실행

```bash
npm install
cp .env.example .env.local   # 키 두 개를 적습니다. 서버에서만 읽습니다.
npm run dev
npm test
SHOPS_FILE=tests/fixture.json npm run dev   # 지어낸 가게로 화면만 볼 때
```

## 자료를 만드는 순서

1. `/api/shops?region=busan`이 GenRank.com API `GET /api/v2/questions/places-cafes--{지역}/results`에서 AI가 말한 카페를 읽습니다.
2. 공공데이터포털 인허가 조회서비스 세 가지(`rest_cafes_v2`, `general_restaurants_v2`, `bakeries`)에서 같은 이름과 지역의 기록을 찾습니다. 새 조회 서비스는 시군구 코드가 있어야 답하므로 `src/data/councils.json`의 코드마다 나눠 묻습니다.
3. `src/lib/judge.ts`가 영업, 폐업, 보류로 가릅니다. 조금이라도 다른 가게일 수 있으면 보류하고 문제로 내지 않습니다.
4. `npm run shops -- https://배포주소`가 시군구 단위 지역의 결과를 모아 `src/data/shops.json`에 저장합니다. 인허가 조회는 서비스마다 하루 1,000번쯤에서 막혀 며칠에 나눠 이어받습니다. 게임은 이 파일만 읽습니다.

한 판에 폐업한 곳을 3~5곳 일부러 섞고, 그 사실과 실제 비율을 화면에 적습니다.
