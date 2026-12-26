import Link from "next/link";
import { PhoneCall, UserRound } from "lucide-react";
import { Chat } from "@/components/chat";
import { getStore } from "@/lib/server/content";
import { viewer } from "@/lib/server/identity";
import { displayName, persianDigits, phoneText } from "@/lib/store";

export const metadata = {title: "گفت‌وگو با پشتیبانی", robots: {index:false, follow:false}};
export default async function Support({searchParams}: {searchParams: Promise<{model?: string}>}) {
  const [user, {settings, products}, query] = await Promise.all([viewer(), getStore(), searchParams]);
  const member = user?.role === "customer";
  const product = products.find(p => p.code === query.model);
  const initial = product ? `سلام، برای ${product.name} با کد ${persianDigits(product.code)} راهنمایی و قیمت می‌خواهم.` : "";
  return <div className="inner-page support-page">
    <div className="wrap support-layout">
      <Chat title={`پشتیبانی ${settings.name}`} greeting={settings.supportIntro} initial={initial}/>
      <aside className="panel support-aside">
        <h1>ارتباط با پشتیبانی</h1>
        <p>برای راهنمایی دقیق‌تر می‌توانید کد مدل، ابعاد چهارچوب و عکس ورودی را بفرستید.</p>
        <a href={`tel:${settings.phone}`} className="outline-btn"><PhoneCall size={18}/><bdi dir="ltr">{phoneText(settings.phone)}</bdi></a>
        <hr/>
        {member ? <><strong>{displayName(user)}</strong><p>این گفت‌وگو در حساب شما ذخیره می‌شود.</p><Link className="text-link" href="/account"><UserRound size={17}/>حساب کاربری</Link></> : <>
          <strong>گفت‌وگو به‌عنوان مهمان</strong>
          <p>پیام‌های مهمان فقط با همین مرورگر در دسترس‌اند. برای نگهداری گفت‌وگو در حساب خود وارد شوید.</p>
          <Link className="text-link" href="/login?next=support"><UserRound size={17}/>ورود یا ثبت‌نام</Link>
        </>}
      </aside>
    </div>
  </div>;
}
