/** 약속은 주소에만 담는다. 서버에 저장하지 않는다. */
export interface Meet { q: string; s: string; d: string; t: string }
const DAYS = "일월화수목금토";

export function readMeet(get: (k: string) => string | null | undefined): { q: string; s: string; d: string | null; t: string | null } | null {
  const q = get("q") ?? "", s = get("s") ?? "", d = get("d") ?? "", t = get("t") ?? "";
  if (!/^[a-z-]{2,40}$/.test(q) || !/^[0-9a-f-]{36}$/.test(s)) return null;
  const real = /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
  return { q, s, d: real ? d : null, t: /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : null };
}
export const meetPath = (m: { q: string; s: string; d?: string; t?: string }) => `/meet?${new URLSearchParams({ q: m.q, s: m.s, ...(m.d && m.t ? { d: m.d, t: m.t } : {}) })}`;
/** 12월 26일 토요일 오후 2시 30분 */
export function when(d: string, t: string): string {
  const day = new Date(d), [h, m] = t.split(":").map(Number);
  return `${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일 ${DAYS[day.getUTCDay()]}요일 ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${m ? ` ${m}분` : ""}`;
}
/** 다가오는 토요일. 토요일이면 오늘 */
export function nextSaturday(today: string): string {
  const day = new Date(today);
  day.setUTCDate(day.getUTCDate() + ((6 - day.getUTCDay() + 7) % 7));
  return day.toISOString().slice(0, 10);
}
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
/** 달력 파일. 줄이 75바이트를 넘으면 나누라는 규칙(RFC 5545)을 지킨다. */
export function calendar(m: Meet, name: string, address: string, url: string, now: number): string {
  const start = Date.parse(`${m.d}T${m.t}:00+09:00`);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//eopneun-gage//KO", "BEGIN:VEVENT", `UID:${m.s}-${m.d}-${m.t.replace(":", "")}@eopneun-gage`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + 5_400_000)}`,
    `SUMMARY:${escape(name)}`, `LOCATION:${escape(address)}`, `DESCRIPTION:${escape(`출발 전에 아직 영업 중인지 확인하세요.\n${url}`)}`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT3H", `DESCRIPTION:${escape(`${name}, 출발 전에 확인하기`)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
  return lines.map(fold).join("\r\n") + "\r\n";
}
function fold(line: string): string {
  const out: string[] = [];
  let part = "", size = 0;
  for (const c of line) {
    const n = new TextEncoder().encode(c).length;
    if (size + n > 74) { out.push(part); part = " "; size = 1; }
    part += c; size += n;
  }
  return [...out, part].join("\r\n");
}
