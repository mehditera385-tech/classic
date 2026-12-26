"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
export default function ErrorView({reset}: {error:Error & {digest?:string}; reset:()=>void}) {
  return <main className="inner-page min-h-screen grid place-items-center text-center px-6">
    <div className="grid justify-items-center gap-5">
      <img src="/emblem.svg" alt="کلاسیک درب" width="80" height="76"/>
      <h1 className="gold-text text-3xl">صفحه بارگیری نشد</h1>
      <p>لطفاً کمی بعد دوباره تلاش کنید.</p>
      <div className="button-row">
        <button className="gold-btn" onClick={reset}>تلاش دوباره<RefreshCw size={18}/></button>
        <Link className="outline-btn" href="/">صفحه اصلی</Link>
      </div>
    </div>
  </main>;
}
