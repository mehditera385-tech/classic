import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {title: "صفحه پیدا نشد"};
export default function NotFound() {
  return <main className="inner-page min-h-screen grid place-items-center text-center px-6">
    <div className="grid justify-items-center gap-5">
      <img src="/emblem.svg" alt="کلاسیک درب" width="80" height="76"/>
      <h1 className="gold-text text-3xl">صفحه پیدا نشد</h1>
      <p>نشانی واردشده درست نیست یا این صفحه جابه‌جا شده است.</p>
      <Link href="/" className="gold-btn">بازگشت به صفحه اصلی<ArrowLeft size={18}/></Link>
    </div>
  </main>;
}
