# 없는 가게 찾기

AI가 추천한 카페 10곳 가운데 폐업 신고된 곳을 60초 안에 골라내는 게임입니다. 정답은 행정안전부 인허가 기록으로 확인합니다.

## 실행

```bash
npm install
cp .env.example .env.local   # GenRank 키를 적습니다. 서버에서만 읽습니다.
npm run dev
npm test
SHOPS_FILE=tests/fixture.json npm run dev   # 지어낸 가게로 화면만 볼 때
```

## 자료를 만드는 순서

1. `node scripts/named.ts https://배포주소`가 GenRank.com API `GET /api/v2/questions/places-cafes--{지역}/results`에서 AI가 말한 카페를 75개 지역에서 읽어 `data/named.json`에 적습니다. 키는 서버의 `/api/named`만 읽습니다.
2. 공공데이터포털에서 행정안전부 인허가 전국 파일 세 개([휴게음식점](https://www.data.go.kr/data/15006730/fileData.do), [일반음식점](https://www.data.go.kr/data/15045016/fileData.do), [제과점영업](https://www.data.go.kr/data/15044973/fileData.do))를 브라우저로 받습니다.
3. `node scripts/licences.ts 받은폴더`가 이름이나 주소가 겹치는 기록만 `data/licences.json`에 남깁니다.
4. `npm run shops`가 `src/lib/judge.ts`로 영업, 폐업, 보류를 가려 `src/data/shops.json`에 저장합니다. 조금이라도 다른 가게일 수 있으면 보류하고 문제로 내지 않습니다. 게임은 이 파일만 읽습니다.

한 판에 폐업한 곳을 3~5곳 일부러 섞고, 그 사실과 실제 비율을 화면에 적습니다.
