# 없는 가게 찾기

**AI가 추천한 카페 중 기록을 확인한 4,008곳에서 93곳이 이미 폐업 신고된 곳이었습니다.** Microsoft Copilot은 689곳 중 37곳, 네이버 AI 브리핑은 1,258곳 중 1곳이었습니다. 이것을 60초 게임으로 만들었습니다. AI가 추천한 카페 10곳을 보고 "있어요"와 "없어요"로 고르면, 정부 인허가 기록으로 바로 정답을 보여 줍니다.

- 해 보기: https://eopneun-gage.vercel.app
- 한 판을 끝까지 하는 영상: [docs/play.mp4](docs/play.mp4) (47초)

![첫 화면, 문제, 폐업한 가게의 정답, 결과](docs/screens.png)

AI 답변은 2026년 11월 1일 주부터 12월 20일 주까지, 인허가 기록은 12월 24일에 받은 전국 파일입니다. Microsoft Copilot과 Google AI Mode의 답변은 11월 29일 주까지만, Gemini 3.5 Flash-Lite의 답변은 11월 15일 주부터만 있습니다.

## 휴대폰에서 잰 값

배포된 주소에서 Chromium으로 한 판을 끝까지 하며 쟀습니다. 실제 휴대폰으로 잰 값은 아닙니다.

| 화면 | 옆으로 넘침 | "있어요" 단추의 아래 끝 | 44px보다 낮은 단추 | 콘솔 오류 |
|---|---|---|---|---|
| 320×568 | 0px | 558px | 0개 | 0건 |
| 360×740 | 0px | 530px | 0개 | 0건 |
| 390×844 | 0px | 570px | 0개 | 0건 |
| 768×1024 | 0px | 570px | 0개 | 0건 |
| 1280×800 | 0px | 570px | 0개 | 0건 |

모든 크기에서 답을 고르는 단추가 스크롤 없이 보입니다. 320×568에서는 정답 설명 아래의 "다음 가게"를 보려면 조금 내려야 합니다.

## 실행

Node.js 22.18 이상이 필요합니다.

```bash
npm install
npm run dev
npm test
```

가게 자료가 저장소에 들어 있어 키 없이도 게임이 됩니다. 새 AI 답변을 모을 때만 `.env.example`을 `.env.local`로 복사해 GenRank 키를 적습니다. 키는 서버에서만 읽습니다.

## GenRank.com API를 쓰는 곳

`GET /api/v2/questions/places-cafes--{지역}/results?language=ko&week={주}`

`responses[].entities`에서 AI마다 말한 카페를 읽고 `models`에서 AI 이름을 붙입니다. 75개 지역을 여덟 주 동안 모았습니다. 문제, 정답 아래의 "어느 AI가 추천했는지", AI별 표, 시도 페이지의 추천 목록이 모두 여기서 나옵니다. 정답 화면에서 GenRank의 가게 페이지와 질문 페이지로 갈 수 있습니다.

## 자료를 만드는 순서

1. `node scripts/named.ts https://배포주소`가 GenRank.com API `GET /api/v2/questions/places-cafes--{지역}/results`에서 AI가 말한 카페를 75개 지역에서 읽어 `data/named.json`에 적습니다. 키는 서버의 `/api/named`만 읽습니다.
2. 공공데이터포털에서 행정안전부 인허가 전국 파일 세 개([휴게음식점](https://www.data.go.kr/data/15006730/fileData.do), [일반음식점](https://www.data.go.kr/data/15045016/fileData.do), [제과점영업](https://www.data.go.kr/data/15044973/fileData.do))를 브라우저로 받습니다.
3. `node scripts/licences.ts 받은폴더`가 이름이나 주소가 겹치는 기록만 `data/licences.json`에 남깁니다.
4. `npm run shops`가 `src/lib/judge.ts`로 영업, 폐업, 보류를 가려 `src/data/shops.json`에 저장합니다. 조금이라도 다른 가게일 수 있으면 보류하고 문제로 내지 않습니다. 게임은 이 파일만 읽습니다.

## 판을 만드는 규칙

- 한 판에 폐업한 곳을 3~5곳 일부러 섞고, 그 사실과 실제 비율을 첫 화면에 적습니다.
- 판 번호가 같으면 누구에게나 같은 10곳이 나옵니다. 한국 시간 자정에 새 판이 열립니다.
- 시도 페이지 17개가 있습니다. 폐업이 다섯 곳이 안 되는 시도는 영남, 충청처럼 이웃과 묶거나 전국에서 뽑고, 그렇게 했다고 화면에 적습니다.
- 정답은 문을 닫았다는 신고 기록이며 직접 찾아가 확인한 것이 아닙니다. 판정 기준은 [/rules](https://eopneun-gage.vercel.app/rules)에 있습니다.
