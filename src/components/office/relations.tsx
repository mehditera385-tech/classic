"use client";

import { useState } from "react";
import { LockKeyhole, MessageSquare, MessagesSquare, Star, Trash2, UnlockKeyhole, UserRound } from "lucide-react";
import { type Account, type Customer, type Feedback, type Thread, displayName, formatDate, persianDigits, phoneText, surveyCategories } from "@/lib/store";
import { errorText, request } from "@/lib/client";
import { Chat } from "../chat";
import { Confirm } from "../dialog";
import { AdminSearch, matches, Status, useList } from "./common";

export function Inbox({selected, choose}: {selected: Account|null; choose: (person:Account|null)=>void}) {
  const {data, loading, error, refresh} = useList<Thread>("threads", 4800);
  const [q, setQ] = useState("");
  const visible = data.filter(person => matches(q, displayName(person), person.phone, person.username, person.lastMessage));
  return <div className={`inbox ${selected ? "has-chat" : ""}`}>
    <div className="threads panel">
      <div className="thread-tools">
        <div className="line-between"><strong>گفت‌وگوها</strong><span>{persianDigits(data.length)}</span></div>
        <AdminSearch value={q} change={setQ} label="جست‌وجوی مشتری یا پیام"/>
      </div>
      <div className="thread-list">
        <Status loading={loading} error={error} empty={!visible.length ? q ? "نتیجه‌ای پیدا نشد." : "هنوز پیامی دریافت نشده است." : ""}/>
        {visible.map(person => <button type="button" key={person.id} aria-pressed={selected?.id === person.id} onClick={() => choose(person)}>
          <span className="round-mark"><UserRound size={18}/></span>
          <span className="thread-preview"><b>{displayName(person)}</b><span>{person.lastMessage || "عکس"}</span></span>
          {person.unread > 0 ? <span className="thread-count">{persianDigits(person.unread)}</span> : <time>{new Date(person.latest).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Tehran"})}</time>}
        </button>)}
      </div>
    </div>
    {selected ? <Chat key={selected.id} thread={selected} activity={refresh} back={() => choose(null)}/> :
      <div className="empty-inbox panel"><div className="round-mark"><MessagesSquare size={30}/></div><h2>پیام‌های پشتیبانی</h2><p>برای خواندن و پاسخ دادن، یک گفت‌وگو را انتخاب کنید.</p></div>}
  </div>;
}

export function Customers({open}: {open:(person:Account)=>void}) {
  const {data, error, setError, loading, refresh} = useList<Customer>("customers");
  const [q,setQ] = useState("");
  const [person,setPerson] = useState<Customer|null>(null);
  const [busy,setBusy] = useState(false);
  const visible = data.filter(who => matches(q, displayName(who), who.phone, who.username));
  async function block() {
    if (!person) return;
    setBusy(true);
    try {await request("/api/manage", {action:"block", id:person.id, blocked:!person.blocked}); await refresh();}
    catch(e) {setError(errorText(e));}
    finally {setBusy(false); setPerson(null);}
  }
  return <div className="office-section panel">
    <div className="line-between list-head">
      <h2>کاربران ثبت‌نام‌شده <span>({persianDigits(data.length)})</span></h2>
      <AdminSearch value={q} change={setQ}/>
    </div>
    <Status loading={loading} error={error} empty={!visible.length ? "کاربری پیدا نشد." : ""}/>
    <div className="office-list">{visible.map(who => <div className="customer-row" key={who.id}>
      <div className="customer-info"><b>{displayName(who)}</b><small>{who.username}</small></div>
      <a href={`tel:${who.phone}`} dir="ltr">{phoneText(who.phone || "")}</a>
      <small>عضویت: {formatDate(who.createdAt,false)}</small>
      <div className="button-row">
        {!who.blocked && <button className="outline-btn" onClick={() => open(who)}><MessageSquare size={16}/>گفت‌وگو</button>}
        <button className="muted-btn" onClick={() => setPerson(who)}>{who.blocked ? <><UnlockKeyhole size={16}/>فعال‌سازی</> : <><LockKeyhole size={16}/>غیرفعال کردن</>}</button>
      </div>
    </div>)}</div>
    {person && <Confirm title={person.blocked ? "فعال‌سازی حساب" : "غیرفعال کردن حساب"} label="تأیید" detail={person.blocked ? `امکان ورود دوباره برای ${displayName(person)} فعال شود؟` : `با غیرفعال کردن حساب ${displayName(person)}، نشست‌ها بسته می‌شوند و کاربر دیگر نمی‌تواند وارد شود. ادامه می‌دهید؟`} close={() => setPerson(null)} confirm={block} busy={busy}/>}
  </div>;
}

export function SurveyResults() {
  const {data, error, setError, loading, refresh} = useList<Feedback>("feedback");
  const [category, setCategory] = useState("");
  const [toRemove, setToRemove] = useState<number | null>(null);
  const [busy,setBusy] = useState(false);
  const visible = data.filter(row => !category || row.category === category);
  const avg = visible.length ? (visible.reduce((total,row)=>total+row.rating,0) / visible.length).toLocaleString("fa-IR", {maximumFractionDigits:1}) : "—";
  async function remove() {
    setBusy(true);
    try {await request("/api/manage", {action:"delete-feedback",id:toRemove}); await refresh();}
    catch(e) {setError(errorText(e));}
    finally {setToRemove(null); setBusy(false);}
  }
  return <div className="office-section panel">
    <div className="category-tabs">{["", ...surveyCategories].map(key => <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{key || "همه نظرات"}</button>)}</div>
    <div className="result-summary">
      <div><b>{persianDigits(visible.length)}</b><span>نظر ثبت‌شده</span></div>
      <div><b>{avg} <Star size={22} fill="currentColor"/></b><span>میانگین از ۵</span></div>
      <div className="histogram">{[5,4,3,2,1].map(num => {
        const count = visible.filter(r => r.rating === num).length;
        return <div key={num}><span>{persianDigits(num)}</span><meter min="0" max={visible.length || 1} value={count} aria-label={`${persianDigits(num)} ستاره`}/><span>{persianDigits(count)}</span></div>;
      })}</div>
    </div>
    <Status loading={loading} error={error} empty={!visible.length ? "هنوز نظری ثبت نشده است." : ""}/>
    <div className="office-list">{visible.map(row => <article className="survey-row" key={row.id}>
      <div className="line-between">
        <b>{row.firstName ? `${row.firstName} ${row.lastName}` : "مهمان"} <span> • {row.category}</span></b>
        <div className="button-row"><span className="stars-inline" aria-label={`${persianDigits(row.rating)} ستاره`}>{"★".repeat(row.rating)}</span><button aria-label="حذف نظر" className="icon-btn remove-btn" onClick={() => setToRemove(row.id)}><Trash2 size={17}/></button></div>
      </div>
      <small>{row.question}</small>
      {row.text && <p>{row.text}</p>}
      <time>{formatDate(row.createdAt)}</time>
    </article>)}</div>
    {toRemove && <Confirm title="حذف نظر" detail="این نظر از نتایج نظرسنجی حذف شود؟" confirm={remove} close={() => setToRemove(null)} busy={busy}/>}
  </div>;
}
