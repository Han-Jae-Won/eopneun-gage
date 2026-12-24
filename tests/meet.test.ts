import { expect, it } from "vitest";
import { calendar, meetPath, nextSaturday, readMeet, when } from "@/lib/meet";

const s = "3e4974cd-04ba-47cc-b58b-4b37aed2e666";
const read = (x: Record<string, string>) => readMeet((k) => x[k]);
it("약속 주소를 그대로 읽고, 없는 날짜와 이상한 값은 버린다", () => {
  const m = { q: "busan", s, d: "2026-12-26", t: "14:00" };
  expect(read(Object.fromEntries(new URL(`http://x${meetPath(m)}`).searchParams))).toEqual(m);
  expect(read({ ...m, d: "2026-02-30" })?.d).toBeNull();
  expect(read({ ...m, t: "25:00" })?.t).toBeNull();
  expect(read({ ...m, s: "<script>" })).toBeNull();
});
it("날짜를 우리말로 쓰고 다가오는 토요일을 찾는다", () => {
  expect(when("2026-12-26", "14:30")).toBe("12월 26일 토요일 오후 2시 30분");
  expect(when("2026-12-27", "00:00")).toBe("12월 27일 일요일 오전 12시");
  expect(nextSaturday("2026-12-24")).toBe("2026-12-26");
  expect(nextSaturday("2026-12-26")).toBe("2026-12-26");
});
it("달력 파일은 한국 시간을 옮겨 적고 긴 줄을 나눈다", () => {
  const text = calendar({ q: "busan", s, d: "2026-12-26", t: "08:00" }, "가, 나", "부산광역시 해운대구 아주아주아주아주아주아주아주 긴 길 1", "https://x.test/meet", 0);
  expect(text).toContain("DTSTART:20261225T230000Z");
  expect(text).toContain("SUMMARY:가\\, 나");
  for (const l of text.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
});
