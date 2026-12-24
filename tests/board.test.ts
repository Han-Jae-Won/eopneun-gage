import { describe, expect, it } from "vitest";
import { board, boardDay, boardNo, grade, playable, readMarks, readScore, SIZE } from "@/lib/board";
import { readCafes } from "@/lib/genrank";
import type { Shop } from "@/lib/types";
import fixture from "./fixture.json";

const shops = fixture.shops as Shop[];
describe("판", () => {
  it("번호가 같으면 같은 판, 다르면 다른 판이다", () => {
    expect(board(shops, 3, "a")).toEqual(board(shops, 3, "a"));
    expect(board(shops, 3, "a")).not.toEqual(board(shops, 4, "a"));
  });
  it("늘 서로 다른 10곳이고 폐업은 3~5곳이다", () => {
    const seen = new Set<number>();
    for (let n = 1; n <= 60; n++) {
      const b = board(shops, n, "a"), k = b.filter((s) => s.answer === "closed").length;
      expect(new Set(b.map((s) => s.id)).size).toBe(SIZE);
      seen.add(k);
    }
    expect([...seen].sort()).toEqual([3, 4, 5]);
  });
  it("폐업이 다 나오기 전에는 같은 폐업이 다시 나오지 않는다", () => {
    const ids = [1, 2, 3].flatMap((n) => board(shops, n, "a").filter((s) => s.answer === "closed").map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("한국 시간 자정에 바뀐다", () => {
    expect(boardNo(Date.parse("2026-12-24T14:59:59Z"))).toBe(1);
    expect(boardNo(Date.parse("2026-12-24T15:00:00Z"))).toBe(2);
  });
  it("답하지 못한 가게는 틀린 것으로 센다", () => {
    const b = board(shops, 1, "a"), g = grade(b, [b[0].answer]);
    expect(g.right).toBe(1);
    expect(g.caught + g.fooled).toBe(g.closed);
  });
  it("전부 없어요로 찍으면 영업 중인 곳은 틀린 것으로 센다", () => {
    const b = board(shops, 1, "a"), g = grade(b, b.map(() => "closed" as const));
    expect(g).toMatchObject({ fooled: 0, right: g.closed, wronged: SIZE - g.closed });
  });
  it("자료가 모자라면 판을 열지 않는다", () => expect(playable(shops.slice(0, 12))).toBe(false));
  it("점수는 0에서 10까지만 받는다", () => expect(["0", "10", "11", "-1", "x", undefined].map(readScore)).toEqual([0, 10, null, null, null, null]));
});
it("GenRank 답변에서 카페마다 말한 AI를 한 번씩 모은다", () => {
  const e = { id: "1", slug: "s", name: "구름다방" };
  const got = readCafes({ week_start: "2026-12-20", models: [{ model_id: "a", name: "A" }, { model_id: "b", name: "B" }], responses: [
    { model_id: "a", status: "ok", entities: [e, e] }, { model_id: "b", status: "ok", entities: [e] }, { model_id: "b", status: "failed", entities: [{ ...e, id: "2" }] }] });
  expect(got.cafes).toEqual([{ ...e, ais: ["A", "B"] }]);
});
it("판 날짜는 온 날까지만 붙이고, 결과 표시는 열 칸만 받는다", () => {
  const now = Date.parse("2026-12-25T03:00:00Z");
  expect([boardDay(1, now), boardDay(2, now), boardDay(3, now)]).toEqual(["2026-12-24", "2026-12-25", null]);
  expect(readMarks("1010101010")?.filter(Boolean)).toHaveLength(5);
  expect([readMarks("101"), readMarks("10101010102"), readMarks(null)]).toEqual([null, null, null]);
});
