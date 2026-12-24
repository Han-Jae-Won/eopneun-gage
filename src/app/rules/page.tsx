import type { Metadata } from "next";
import Link from "next/link";
import { closedCount, data } from "@/lib/data";
import { categoryLink, date, span } from "@/lib/text";

export const metadata: Metadata = { title: "판정 기준", description: "AI가 추천한 카페가 아직 있는지 무엇으로 판정하는지, 어떤 가게를 문제에서 빼는지 적었습니다.", alternates: { canonical: "/rules" } };

const OUT = [
  "비슷한 이름의 가게가 같은 지역에서 영업 중일 때",
  "같은 이름의 가게가 같은 시도의 다른 시군구에서 영업 중일 때. 옮겼을 수 있습니다.",
  "폐업 무렵 같은 자리에 새 허가가 났을 때. 이름이나 주인만 바뀌었을 수 있습니다.",
  "허가를 받고 반년 안에 폐업했을 때. 축제나 장터에 잠깐 낸 가게일 수 있습니다.",
  "2023년 전에 폐업했을 때. 이름만 같은 다른 가게일 수 있습니다.",
  "한식, 주점처럼 카페가 아닌 업태로 허가받은 곳일 때",
  "이름이 두 글자 이하이거나 지점 이름일 때",
  "인허가 기록에서 같은 이름을 찾지 못했을 때. 기록이 없다고 가게가 없는 것은 아닙니다.",
];
export default function Rules() {
  const n = data.shops.length;
  return (
    <article className="pt-4 leading-7">
      <h1 className="font-sign text-4xl">판정 기준</h1>
      <p className="mt-3 text-lg leading-8">‘없는 가게’는 정부 인허가 기록에 <strong>폐업으로 신고된 곳</strong>만 뜻합니다.</p>
      <h2 className="mt-7 font-sign text-2xl">확인하는 순서</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5">
        <li><a className="underline underline-offset-4" href={categoryLink}>GenRank.com</a>에서 지역별 카페 질문에 AI들이 답한 가게 이름을 모읍니다.</li>
        <li>행정안전부 인허가 자료의 휴게음식점, 일반음식점, 제과점영업에서 이름과 지역이 같은 기록을 찾습니다.</li>
        <li>같은 이름이 영업 중이면 ‘있어요’, 폐업 기록만 있으면 ‘없어요’가 정답입니다.</li>
      </ol>
      <h2 className="mt-7 font-sign text-2xl">문제로 내지 않는 가게</h2>
      <ul className="mt-2 list-disc space-y-2 pl-5">{OUT.map((t) => <li key={t}>{t}</li>)}</ul>
      {n > 0 && <>
        <h2 className="mt-7 font-sign text-2xl">지금 자료</h2>
        <p className="mt-2">AI 답변은 {span(data.weeks)}, 인허가 기록은 {date(data.checkedOn)}에 받은 전국 파일 기준입니다. {data.regions}개 지역에서 AI가 말한 카페 {data.asked.toLocaleString()}곳 중 {n.toLocaleString()}곳의 기록을 확인했고, 그중 {closedCount}곳이 폐업 신고된 곳이었습니다.</p>
      </>}
      <h2 className="mt-7 font-sign text-2xl">약속을 잡는 동네 페이지</h2>
      <p className="mt-2">동네 페이지는 GenRank의 그 지역 질문을 하루에 한 번 다시 읽습니다. 새 측정 주가 나오면 카페 목록이 바뀌고, 가게마다 위의 판정을 붙입니다. 아직 대조하지 않은 새 이름은 ‘기록이 분명하지 않은 곳’에 넣습니다.</p>
      <p className="mt-7 border-t border-line pt-4">신고가 늦어진 가게나 그 뒤에 다시 연 가게는 실제와 다를 수 있습니다. 찾아가기 전에는 가게에 직접 확인해 주세요.</p>
      <Link href="/" className="mt-5 flex min-h-14 items-center justify-center rounded-md bg-ink font-sign text-2xl text-white">게임으로 돌아가기</Link>
    </article>
  );
}
