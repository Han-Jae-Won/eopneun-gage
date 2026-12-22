/** 이 기기에만 남기는 판별 최고 기록 */
type Past = Record<string, number>;
const KEY = "eopneun-gage:past", NONE: Past = {};
let raw: string | null = null, value: Past = NONE;
const listeners = new Set<() => void>();

export function read(): Past {
  let now: string | null = null;
  try { now = localStorage.getItem(KEY); } catch { return value; }
  if (now !== raw) { raw = now; try { value = now ? (JSON.parse(now) as Past) : NONE; } catch { value = NONE; } }
  return value;
}
export const serverPast = () => NONE;
export function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function save(key: string, score: number) {
  const now = read();
  if ((now[key] ?? -1) >= score) return;
  try { localStorage.setItem(KEY, JSON.stringify({ ...now, [key]: score })); } catch { /* 저장이 막힌 브라우저에서는 기록 없이 논다 */ }
  listeners.forEach((f) => f());
}
