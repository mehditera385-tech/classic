"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowRight, Check, CheckCheck, ChevronUp, Headset, ImagePlus, LockKeyhole, SendHorizontal, Trash2, UserRound, X } from "lucide-react";
import { type Account, type ChatMessage, fileLimit, imageHint, displayName, phoneText } from "@/lib/store";
import { request, errorText } from "@/lib/client";
import { Confirm, Modal, Notice, Spinner } from "./dialog";
import "./chat.css";

type ChatProps = {
  greeting?: string;
  title?: string;
  initial?: string;
  thread?: Account;
  back?: () => void;
  activity?: () => void;
};
type Batch = { messages: ChatMessage[]; more: boolean };
const time = new Intl.DateTimeFormat("fa-IR", {hour:"2-digit", minute:"2-digit", timeZone:"Asia/Tehran"});
const day = new Intl.DateTimeFormat("fa-IR", {dateStyle: "medium", timeZone:"Asia/Tehran"});
export function Chat({title, greeting, initial = "", thread, back, activity}: ChatProps) {
  const staff = !!thread;
  const query = thread ? `?thread=${encodeURIComponent(thread.id)}` : "";
  const api = `/api/chat${query}`;
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [older, setOlder] = useState(false);
  const [more, setMore] = useState(false);
  const [text, setText] = useState(initial);
  const [selected, setSelected] = useState<{file: File; url:string} | null>(null);
  const [sending, setSending] = useState(false);
  const [zoom, setZoom] = useState("");
  const [remove, setRemove] = useState<number | "all" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState("");
  const view = useRef<HTMLDivElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const writer = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const acknowledged = useRef(0);
  const historyEnd = useRef(false);
  const version = useRef(0);
  const scroll = useCallback(() => {
    const el = view.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, []);
  useEffect(() => {
    let active = true;
    let getting = false;
    const read = async () => {
      if (getting || document.hidden) return;
      getting = true;
      const before = version.current;
      try {
        const list = await request<Batch>(api);
        if (!active || version.current !== before) return;
        setOffline("");
        setItems(prev => {
          const first = list.messages[0]?.id;
          const history = list.more && first ? prev.filter(m => m.id < first) : [];
          const next = [...history, ...list.messages];
          if (next.length === prev.length && next.every((item,i)=> prev[i].id === item.id && prev[i].seen === item.seen)) return prev;
          return next;
        });
        setMore(list.more && !historyEnd.current);
        const latest = list.messages.filter(m => !m.seen && m.byAdmin !== !!thread).at(-1)?.id || 0;
        if (latest > acknowledged.current && !document.hidden) {
          if (thread) await request("/api/manage", {action:"seen", thread:thread.id, id:latest});
          else await request("/api/chat/status", {id:latest});
          acknowledged.current = latest;
          activity?.();
        }
      } catch (e) {if (active) setOffline(errorText(e));}
      finally {getting = false; if (active) setLoading(false);}
    };
    read();
    const timer = window.setInterval(read, 3200);
    document.addEventListener("visibilitychange", read);
    return () => {active=false; window.clearInterval(timer); document.removeEventListener("visibilitychange", read);};
  }, [api, thread, activity]);
  useEffect(() => {
    const frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [items, selected, loading, scroll]);
  useEffect(() => {
    const box = view.current;
    if (!box) return;
    const watch = new ResizeObserver(scroll);
    watch.observe(box);
    return () => watch.disconnect();
  }, [scroll]);
  useEffect(() => () => {if (selected) URL.revokeObjectURL(selected.url);}, [selected]);
  useEffect(() => {
    if (!writer.current) return;
    writer.current.style.height = "auto";
    writer.current.style.height = `${Math.min(writer.current.scrollHeight, 142)}px`;
  }, [text]);
  async function loadOlder() {
    if (!items.length || older) return;
    const previousHeight = view.current?.scrollHeight || 0;
    setOlder(true);
    try {
      const list = await request<Batch>(`${api}${query ? "&" : "?"}before=${items[0].id}`);
      stick.current = false;
      historyEnd.current = !list.more;
      setMore(list.more);
      setItems(current => [...list.messages, ...current]);
      requestAnimationFrame(() => {if (view.current) view.current.scrollTop += view.current.scrollHeight - previousHeight;});
    } catch(e) {setError(errorText(e));}
    finally {setOlder(false);}
  }
  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > fileLimit || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError(imageHint);
    setSelected({file, url:URL.createObjectURL(file)});
    setError("");
    writer.current?.focus();
  }
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending || (!text.trim() && !selected)) return;
    setSending(true);
    setError("");
    try {
      const form = new FormData();
      form.set("text", text.trim());
      if (selected) form.set("photo", selected.file);
      const {message} = await request<{message: ChatMessage}>(api, form);
      version.current++;
      stick.current = true;
      setItems(prev => prev.some(m => m.id === message.id) ? prev : [...prev, message]);
      setText(""); setSelected(null);
      setOffline("");
      activity?.();
      requestAnimationFrame(() => writer.current?.focus({preventScroll:true}));
    } catch (e) {setError(errorText(e));}
    finally {setSending(false);}
  }
  async function drop() {
    if (!thread || remove === null || deleting) return;
    setDeleting(true);
    try {
      await request("/api/manage", {action: remove === "all" ? "delete-chat" : "delete-message", thread:thread.id, id:remove});
      version.current++;
      if (remove === "all") {setItems([]); back?.();}
      else setItems(prev => prev.filter(m => m.id !== remove));
      activity?.();
    } catch (e) {setError(errorText(e));}
    finally {setDeleting(false); setRemove(null);}
  }
  return <section className="panel chat-room" aria-label="گفت‌وگو">
    <header className="chat-top">
      {thread && <button type="button" aria-label="بازگشت به فهرست گفت‌وگوها" className="icon-btn chat-back" onClick={back}><ArrowRight size={21}/></button>}
      <span className="round-mark">{thread ? <UserRound size={23}/> : <Headset size={23}/>}</span>
      <div className="chat-party">
        <h2>{thread ? displayName(thread) : title}</h2>
        {thread?.phone ? <a dir="ltr" href={`tel:${thread.phone}`}>{phoneText(thread.phone)}</a> : <small><LockKeyhole size={13}/>گفت‌وگوی خصوصی</small>}
      </div>
      {thread && items.length > 0 && <button type="button" className="icon-btn chat-remove" aria-label="حذف همه پیام‌ها" title="حذف همه پیام‌ها" onClick={() => setRemove("all")}><Trash2 size={19}/></button>}
    </header>
    <div className="chat-flow" role="log" aria-live="polite" ref={view} onScroll={e => {const t=e.currentTarget; stick.current=t.scrollHeight-t.clientHeight-t.scrollTop<90;}}>
      {more && <button type="button" onClick={loadOlder} className="older-btn" disabled={older}>{older ? <Spinner/> : <ChevronUp size={16}/>}پیام‌های قدیمی‌تر</button>}
      {!more && greeting && <div className="message-row"><div className="message-bubble"><p>{greeting}</p></div></div>}
      {loading && <div className="chat-status"><Spinner/></div>}
      {!loading && !items.length && staff && <p className="chat-status">هنوز پیامی وجود ندارد. گفت‌وگو را شروع کنید.</p>}
      {items.map((message, index) => {
        const mine = staff === message.byAdmin;
        const photo = `/api/chat/photo/${message.id}${query}`;
        const date = new Date(message.createdAt);
        const newDay = index === 0 || day.format(date) !== day.format(new Date(items[index-1].createdAt));
        return <div key={message.id}>
          {newDay && <div className="chat-date">{day.format(date)}</div>}
          <div className={`message-row ${mine ? "mine" : ""}`}>
            <div className="message-bubble">
              {message.hasImage && <button type="button" className="message-photo" onClick={() => setZoom(photo)} aria-label="بزرگ‌نمایی عکس پیام"><img src={photo} alt="عکس ارسالی" onLoad={scroll}/></button>}
              {message.text && <p dir="auto">{message.text}</p>}
              <time dateTime={message.createdAt} title={mine ? message.seen ? "خوانده شد" : "ارسال شد" : undefined}>
                {time.format(date)}
                {mine && (message.seen ? <CheckCheck size={15} aria-label="خوانده شد"/> : <Check size={14} aria-label="ارسال شد"/>)}
              </time>
            </div>
            {staff && <button className="icon-btn chat-remove" type="button" onClick={() => setRemove(message.id)} aria-label="حذف پیام" title="حذف پیام"><Trash2 size={16}/></button>}
          </div>
        </div>;
      })}
    </div>
    <form className="composer" noValidate onSubmit={send}>
      <Notice error={offline || error}/>
      {selected && <div className="photo-preview"><button type="button" aria-label="مشاهده عکس انتخابی" onClick={() => setZoom(selected.url)}><img src={selected.url} alt="پیش‌نمایش عکس"/></button><span>عکس آمادهٔ ارسال است.</span><button className="icon-btn" type="button" disabled={sending} onClick={() => setSelected(null)} aria-label="برداشتن عکس"><X size={18}/></button></div>}
      <div className="composer-row">
        <input ref={upload} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} aria-label="فایل عکس"/>
        <button type="button" className="icon-btn" aria-label="افزودن عکس" title="افزودن عکس" onClick={() => upload.current?.click()} disabled={sending}><ImagePlus size={23}/></button>
        <textarea ref={writer} dir="auto" rows={1} maxLength={2000} value={text} aria-label="متن پیام" placeholder="پیام خود را بنویسید…" onChange={e => setText(e.target.value)} readOnly={sending} onKeyDown={e => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer:fine)").matches) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
        }}/>
        <button type="submit" className="chat-send" aria-label="ارسال پیام" title="ارسال پیام" disabled={sending || (!selected && !text.trim())}>{sending ? <Spinner/> : <SendHorizontal size={22}/>}</button>
      </div>
    </form>
    {zoom && <Modal title="نمایش عکس" className="zoom-photo" close={() => setZoom("")}><img src={zoom} alt="عکس گفت‌وگو"/></Modal>}
    {remove !== null && <Confirm title={remove === "all" ? "حذف همهٔ پیام‌ها" : "حذف پیام"} detail={remove === "all" ? "همهٔ پیام‌ها و عکس‌های این گفت‌وگو برای هر دو طرف پاک می‌شوند. ادامه می‌دهید؟" : "این پیام برای هر دو طرف حذف شود؟"} confirm={drop} busy={deleting} close={() => setRemove(null)}/>}
  </section>;
}
