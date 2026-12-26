"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Headset, Menu, PhoneCall, UserRound, X } from "lucide-react";
import { request } from "@/lib/client";
import { phoneText, persianDigits, type Settings } from "@/lib/store";

const menu = [["/", "صفحه اصلی"], ["/products", "محصولات"], ["/about", "درباره ما"], ["/contact", "تماس با ما"], ["/survey", "نظرسنجی"]] as const;
export function Brand({settings}: {settings: Settings}) {
  return <Link className="brand" href="/" aria-label={`${settings.name}، صفحه اصلی`}>
    <img width="76" height="72" src={settings.logo} alt=""/>
    <span className="brand-name gold-text">{settings.name}</span>
  </Link>;
}
export function Phone({phone}: {phone: string}) {
  return <a href={`tel:${phone}`} className="number-link" dir="ltr" aria-label={`تماس با ${phone}`}>
    <PhoneCall strokeWidth={2.2} aria-hidden="true"/>
    <bdi>{phoneText(phone)}</bdi>
  </a>;
}
export function Header({settings, member}: {settings: Settings; member: string}) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => { drawer.current?.close(); }, [pathname]);
  const active = (href: string) => pathname === href ? "page" as const : undefined;
  const accountUrl = member ? "/account" : "/login";
  const accountText = member || "ورود و ثبت‌نام";
  return <header className="main-header">
    <div className="header-container wrap">
      <div className="brand-slot"><Brand settings={settings}/></div>
      <nav className="primary-nav" aria-label="منوی اصلی">
        {menu.map(([href, title]) => <Link key={href} href={href} aria-current={active(href)}>{title}</Link>)}
      </nav>
      <div className="top-actions">
        <Phone phone={settings.phone}/>
        {member ? <Link className="login-link" href="/account" aria-label={`حساب کاربری ${member}`}>
          <UserRound size={21} aria-hidden="true"/><span>{member}</span>
        </Link> : <div className="login-link access-links">
          <Link href="/login" aria-label="ورود"><UserRound size={21} aria-hidden="true"/><span>ورود</span></Link>
          <i aria-hidden="true"/><Link href="/register">ثبت‌نام</Link>
        </div>}
        <button className="menu-open icon-btn" onClick={() => drawer.current?.showModal()} aria-label="باز کردن منو"><Menu/></button>
      </div>
    </div>
    <dialog className="drawer" ref={drawer} aria-label="منوی سایت" onClick={e => {if (e.currentTarget === e.target) drawer.current?.close();}}>
      <div className="drawer-body">
        <div className="line-between"><strong className="gold-text">{settings.name}</strong><button className="icon-btn" onClick={() => drawer.current?.close()} aria-label="بستن منو"><X/></button></div>
        <nav aria-label="منوی موبایل" onClick={() => drawer.current?.close()}>
          {[...menu, ["/support", "گفت‌وگو با پشتیبانی"], [accountUrl, member ? "حساب کاربری" : accountText]].map(([href, label]) =>
            <Link key={href} href={href} aria-current={active(href)}>{label}<ChevronLeft size={17}/></Link>)}
        </nav>
        <Phone phone={settings.phone}/>
      </div>
    </dialog>
  </header>;
}
export function HelpLink() {
  const page = usePathname();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (page === "/support") return;
    let cancelled = false;
    let timer: number | undefined;
    async function checkReplies() {
      if (cancelled || document.hidden) return;
      window.clearTimeout(timer);
      try {
        const reply = await request<{active:boolean; unread:number}>("/api/chat/status");
        if (cancelled) return;
        setUnread(reply.unread);
        if (!reply.active) return;
      } catch { /* A transient network failure need not disturb shopping. */ }
      if (!cancelled) timer = window.setTimeout(checkReplies, 12000);
    }
    checkReplies();
    document.addEventListener("visibilitychange", checkReplies);
    return () => {cancelled=true; window.clearTimeout(timer); document.removeEventListener("visibilitychange", checkReplies);};
  }, [page]);
  if (page === "/support") return null;
  const label = unread ? persianDigits(unread) + " پاسخ خوانده‌نشده از پشتیبانی" : "گفت‌وگو با پشتیبانی";
  return <Link href="/support" className={page === "/" || unread ? "help-float" : "help-float internal-help"} aria-label={label}>
    <Headset aria-hidden="true"/><span>{label}</span>
    {unread > 0 && <b className="new-replies" aria-live="polite">{persianDigits(unread)}</b>}
  </Link>;
}
export function Footer({settings}: {settings: Settings}) {
  return <footer className="site-footer">
    <div className="wrap footer-line">
      <Brand settings={settings}/>
      <nav aria-label="پیوندهای پایین صفحه">
        {menu.slice(1).map(([href, title]) => <Link key={href} href={href}>{title}</Link>)}
        <Link href="/support">پشتیبانی</Link>
      </nav>
      <Phone phone={settings.phone}/>
    </div>
    <p>تمامی حقوق این وب‌سایت برای {settings.name} محفوظ است.</p>
  </footer>;
}
