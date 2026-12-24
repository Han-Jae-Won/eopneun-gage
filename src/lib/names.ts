import { SIDOS, sidoLabel } from "./regions.ts";

export const squash = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^0-9a-z가-힣]/g, "");

/** 괄호 설명과 기호, 띄어쓰기만 없앤다. 비슷한 이름은 같은 가게로 보지 않는다. */
export const plain = (name: string) => squash(name.replace(/\(.*?\)|\[.*?\]/g, " "));

const BRANCH = /\s*[가-힣0-9]{1,8}점$/;

/** 견줄 이름들. 앞에 붙은 시도 이름과 괄호 안 한글 이름을 따로 본다. */
export function variants(name: string): string[] {
  const out = new Set([plain(name)]);
  const inside = name.match(/\(([^)]*[가-힣][^)]*)\)/)?.[1];
  if (inside && !/[가-힣]/.test(name.replace(/\(.*?\)/g, ""))) out.add(squash(inside));
  for (const s of SIDOS) {
    const m = name.trim().match(new RegExp(`^${sidoLabel(s)}\\s+(.+)$`));
    if (m) out.add(plain(m[1]));
  }
  return [...out].filter((v) => v.length >= 2);
}

/** 인허가 자료에서 찾을 말. 자료의 띄어쓰기가 제각각이라 가장 긴 낱말로 넓게 찾고, 판정은 이름 전체로 한다. */
export function searchTerm(name: string): string {
  const hangul = name.match(/\(([^)]*[가-힣][^)]*)\)/)?.[1];
  const outside = name.replace(/\(.*?\)/g, " ").trim();
  const base = hangul && !/[가-힣]/.test(outside) ? hangul : outside;
  const words = base.replace(BRANCH, "").split(/[\s&·・.,'-]+/).filter(Boolean);
  const own = words.filter((w) => !SIDOS.some((s) => sidoLabel(s) === w) && !/^(카페|커피|베이커리|cafe|coffee)$/i.test(w));
  return (own.length ? own : words).sort((a, b) => b.length - a.length)[0] ?? "";
}
export const isBranch = (name: string) => BRANCH.test(name.trim());
