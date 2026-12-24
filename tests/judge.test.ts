import { describe, expect, it } from "vitest";
import { judge, type Row } from "@/lib/judge";
import { readKey, readRows } from "@/lib/licence";
import { searchTerm, variants } from "@/lib/names";
import { councilsOf, inRegion, neighbourCouncils, REGIONS, regionOf } from "@/lib/regions";

const busan = regionOf("busan")!, mapo = regionOf("seoul-mapo")!;
const row = (x: Partial<Row>): Row => ({ name: "구름다방", address: "부산광역시 남구 시험로 1, 2층 (대연동)", licensedOn: "2019-01-01", closedOn: "", service: "휴게음식점", kind: "커피숍", council: "3310000", open: true, ...x });
const shut = (x: Partial<Row> = {}) => row({ open: false, closedOn: "2025-03-02", ...x });
const call = (rows: Row[], near: Row[] = [], name = "구름 다방") => judge(name, busan, rows, "2026-12-20", near).answer;

describe("폐업 판정", () => {
  it("같은 이름이 한 곳 영업 중이면 있어요", () => expect(call([row({}), shut()])).toBe("open"));
  it("술집으로 허가받은 같은 이름은 카페로 보지 않는다", () => {
    expect(call([row({ kind: "호프/통닭" })])).toBe("unknown");
    expect(call([row({ kind: "한식" })])).toBe("open");
  });
  it("폐업 기록만 있으면 없어요", () => expect(call([shut()])).toBe("closed"));
  it.each<[string, Row[], Row[]]>([
    ["기록이 없음", [], []],
    ["다른 지역의 폐업", [shut({ address: "대구광역시 중구 시험로 1" })], []],
    ["비슷한 이름이 영업 중", [shut(), row({ name: "구름다방 광안점" })], []],
    ["다른 지역에서 같은 이름이 영업 중", [shut(), row({ address: "대구광역시 중구 시험로 1" })], []],
    ["오래된 폐업", [shut({ closedOn: "2022-12-31" })], []],
    ["측정 뒤 폐업", [shut({ closedOn: "2026-12-21" })], []],
    ["카페가 아닌 업태", [shut({ kind: "호프/통닭" })], []],
    ["폐업일이 없음", [shut({ closedOn: "" })], []],
    ["폐업 기록 여러 건", [shut(), shut({ closedOn: "2024-01-01" }), shut({ closedOn: "2023-05-01" })], []],
    ["같은 자리에 새 허가", [shut()], [row({ name: "노을식당", licensedOn: "2025-03-10" })]],
    ["같은 자리에 비슷한 이름", [shut()], [row({ name: "구름상회", licensedOn: "2026-01-10" })]],
  ])("%s: 문제로 쓰지 않는다", (_, rows, near) => expect(call(rows, near)).toBe("unknown"));
  it("한참 뒤 들어온 다른 가게는 판정을 바꾸지 않는다", () => expect(call([shut()], [row({ name: "노을식당", licensedOn: "2026-01-10" })])).toBe("closed"));
  it("짧은 이름과 지점 이름은 폐업이라 하지 않는다", () => {
    expect(call([shut({ name: "구름" })], [], "구름")).toBe("unknown");
    expect(call([shut({ name: "구름다방 서면점" })], [], "구름다방 서면점")).toBe("unknown");
  });
});

describe("이름과 지역", () => {
  it("시도 이름과 괄호를 뗀 이름도 견준다", () => {
    expect(variants("부산 구름다방(본관)")).toContain("구름다방");
    expect(variants("CLOUD (구름다방)")).toContain("구름다방");
    expect(variants("구름")).toEqual(["구름"]);
  });
  it("가장 긴 낱말로 찾는다", () => {
    expect(searchTerm("카페 구름다방 서면점")).toBe("구름다방");
    expect(searchTerm("Cloud Dabang (구름다방)")).toBe("구름다방");
  });
  it("시군구는 시도 바로 뒤가 같을 때만 맞다", () => {
    expect(inRegion("서울특별시 마포구 시험로 1", mapo)).toBe(true);
    expect(inRegion("서울특별시 서대문구 마포구길 1", mapo)).toBe(false);
    expect(inRegion("경기도 성남시 분당구 시험로 1", regionOf("gg-bundang")!)).toBe(true);
    expect(inRegion("전남광주통합특별시 서구 시험로 1", regionOf("gwangju")!)).toBe(true);
    expect(inRegion("전남광주통합특별시 목포시 시험로 1", regionOf("gwangju")!)).toBe(false);
    expect(inRegion("전남광주통합특별시 목포시 시험로 1", regionOf("mokpo")!)).toBe(true);
    expect(REGIONS).toHaveLength(75);
  });
});

it("모든 지역에 자치단체 코드가 있다", () => {
  for (const r of REGIONS) expect(councilsOf(r).length, r.label).toBeGreaterThan(0);
  for (const r of REGIONS) for (const c of councilsOf(r)) expect(c, r.label).toMatch(/^\d{7}$/);
  expect(councilsOf(mapo)).toEqual(["3130000"]);
  expect(councilsOf(busan)).toHaveLength(16);
  expect(neighbourCouncils(mapo)).toHaveLength(24);
  expect(neighbourCouncils(busan)).toEqual([]);
});

describe("인허가 응답", () => {
  const body = (item: unknown, totalCount = 1) => ({ response: { header: { resultCode: "0" }, body: { totalCount, items: { item } } } }) as never;
  it("한 건이면 배열이 아니어도 읽는다", () => {
    const { rows, total } = readRows(body({ BPLC_NM: "가", SALS_STTS_NM: "폐업", CLSBIZ_YMD: "20250302", LCPMT_YMD: "2019-01-01", ROAD_NM_ADDR: "", LOTNO_ADDR: "부산" }, 140), "휴게음식점");
    expect(rows[0]).toMatchObject({ open: false, closedOn: "2025-03-02", address: "부산" });
    expect(total).toBe(140);
  });
  it("주소용으로 바뀐 키도 원래 모양으로 읽는다", () => {
    expect(readKey(" ab%2Bc%3D%3D\n")).toBe("ab+c==");
    expect(readKey("ab+c==")).toBe("ab+c==");
  });
  it("오류 응답은 빈 결과로 넘기지 않는다", () => expect(() => readRows({ response: { header: { resultCode: "22" } } }, "x")).toThrow());
});
