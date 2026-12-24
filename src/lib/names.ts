import { SIDOS, sidoLabel } from "./regions.ts";

export const squash = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^0-9a-z가-힣]/g, "");

/** 괄호 설명과 기호, 띄어쓰기만 없앤다. 비슷한 이름은 같은 가게로 보지 않는다. */
export const plain = (name: string) => squash(name.replace(/\(.*?\)|\[.*?\]/g, " "));

const BRANCH = /\s*[가-힣0-9]{1,8}점$/;

const seen = new Map<string, string[]>();
/** 견줄 이름들. 앞에 붙은 시도 이름과 괄호 안 한글 이름을 따로 본다. 같은 기록을 여러 번 견주므로 한 번만 만든다. */
export function variants(name: string): string[] {
  const known = seen.get(name) ?? make(name);
  if (!seen.has(name)) seen.set(name, known);
  return known;
}
function make(name: string): string[] {
  const out = new Set([plain(name)]);
  const inside = name.match(/\(([^)]*[가-힣][^)]*)\)/)?.[1];
  if (inside && !/[가-힣]/.test(name.replace(/\(.*?\)/g, ""))) out.add(squash(inside));
  for (const s of SIDOS) {
    const m = name.trim().match(new RegExp(`^${sidoLabel(s)}\\s+(.+)$`));
    if (m) out.add(plain(m[1]));
  }
  return [...out].filter((v) => v.length >= 2);
}

export const isBranch = (name: string) => BRANCH.test(name.trim());
