"use client";

import { useEffect, useState } from "react";
import { BarChart3, BookOpenText, CheckCircle, ChevronLeft, ContactRound, DoorOpen, ExternalLink, Images, LockKeyhole, MessagesSquare, PanelsTopLeft, Save, ShieldCheck, UsersRound } from "lucide-react";
import { errorText, request } from "@/lib/client";
import { type Account, type Store } from "@/lib/store";
import { Confirm, Notice, Spinner } from "../dialog";
import { Logout } from "../member";
import { OwnerSecurity } from "./security";
import { Customers, Inbox, SurveyResults } from "./relations";
import { MediaLibrary } from "./media";
import { ContentEditor, ProductsEditor } from "./editor";

const sections = {
  inbox: ["پیام‌های پشتیبانی", MessagesSquare],
  website: ["صفحه اصلی و ظاهر", PanelsTopLeft],
  products: ["مدیریت محصولات", DoorOpen],
  media: ["کتابخانهٔ تصاویر", Images],
  contact: ["اطلاعات تماس", ContactRound],
  about: ["متن‌های سایت", BookOpenText],
  feedback: ["نتایج نظرسنجی", BarChart3],
  customers: ["مشتریان", UsersRound],
  security: ["امنیت حساب", LockKeyhole],
} as const;
type Tab = keyof typeof sections;
export function Office({initial, username, factorEnabled}: {initial: Store; username:string; factorEnabled:boolean}) {
  const [factor,setFactor] = useState(factorEnabled);
  const [tab,setTab] = useState<Tab>("inbox");
  const [selected,setSelected] = useState<Account|null>(null);
  const [saved,setSaved] = useState(initial);
  const [store,setStore] = useState(initial);
  const [saving,setSaving] = useState(false);
  const [reset,setReset] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const changed = JSON.stringify(saved) !== JSON.stringify(store);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);
  function update(next: Store) {
    setError(""); setNotice(""); setStore(next);
  }
  async function publish(next: Store) {
    if (saving) return false;
    setError(""); setNotice(""); setSaving(true);
    try {
      const site = await request<Store>("/api/manage", {...next, action:"publish"});
      setSaved(site); setStore(site);
      setNotice("تغییرات ذخیره و در سایت منتشر شد.");
      return true;
    } catch(e) {setError(errorText(e)); return false;}
    finally {setSaving(false);}
  }
  function navigate(key: Tab) {
    setTab(key); setError(""); setNotice("");
    window.scrollTo({top:0, behavior:"instant"});
  }
  const editor = {store, update, publish, saving, error};
  return <div className="office">
    <aside className="office-sidebar">
      <div className="office-name"><img src={saved.settings.logo} alt=""/><div><b>{saved.settings.name}</b><small>پنل مدیریت</small></div></div>
      <nav aria-label="بخش‌های مدیریت">{(Object.keys(sections) as Tab[]).map(key => {
        const [label,Icon] = sections[key];
        return <button key={key} className="office-link" type="button" onClick={() => navigate(key)} aria-current={tab === key ? "page" : undefined}><Icon size={20}/>{label}<ChevronLeft size={15}/></button>;
      })}</nav>
      <div className="account-summary"><div><ShieldCheck size={19}/><b>{username}</b></div><Logout url="/api/manage/auth" destination="/daftar-kd"/></div>
    </aside>
    <main className="office-main">
      <header className="office-top line-between"><h1>{sections[tab][0]}</h1>
        <div className="button-row"><a href="/" target="_blank" rel="noopener noreferrer" className="outline-btn">مشاهده سایت <ExternalLink size={16}/></a><div className="mobile-exit"><Logout url="/api/manage/auth" destination="/daftar-kd"/></div></div>
      </header>
      {changed && <div className="save-bar"><span>تغییرات منتشرنشده دارید.</span><div className="button-row"><button className="muted-btn" disabled={saving} onClick={() => setReset(true)}>انصراف</button><button type="button" className="gold-btn" disabled={saving} onClick={() => publish(store)}>{saving ? <Spinner/> : <Save size={16}/>}ذخیره و انتشار</button></div></div>}
      <Notice error={error}/>
      {notice && <div role="status" className="published"><CheckCircle size={19}/>{notice}</div>}
      {tab === "inbox" && <Inbox selected={selected} choose={setSelected}/>}
      {tab === "customers" && <Customers open={person => {setSelected(person); navigate("inbox");}}/>}
      {tab === "feedback" && <SurveyResults/>}
      {tab === "media" && <MediaLibrary/>}
      {(tab === "website" || tab === "contact" || tab === "about") && <ContentEditor {...editor} section={tab} key={tab}/>}
      {tab === "products" && <ProductsEditor {...editor}/>}
      {tab === "security" && <OwnerSecurity username={username} enabled={factor} change={setFactor}/>}
      {reset && <Confirm title="لغو تغییرات" detail="همهٔ تغییرات منتشرنشده کنار گذاشته شوند؟" label="لغو تغییرات" confirm={() => {update(saved); setReset(false);}} close={() => setReset(false)}/>}
    </main>
  </div>;
}
