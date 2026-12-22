import Link from "next/link";
export default function NotFound() {
  return <div className="pt-6"><h1 className="font-sign text-3xl">이 주소에는 판이 없습니다.</h1><p className="mt-3 leading-7">폐업 기록이 다섯 곳 넘게 모인 지역만 판을 엽니다.</p><Link href="/" className="mt-5 flex min-h-14 items-center justify-center rounded-md bg-ink font-sign text-2xl text-white">오늘의 전국 판 하기</Link></div>;
}
