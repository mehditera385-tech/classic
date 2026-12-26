"use client";

import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {ArrowDown, Check, CircleCheck, Clock3, Copy, FolderOpen, Info, LoaderCircle, MessageCircle, RefreshCw, Send, ShieldCheck} from 'lucide-react';
import {Notice} from '@/components/dialog';
import {persianDigits} from '@/lib/store';
import {isPending,type Report} from '../locked/protocol';
import {approval,messagePath,readinessMessage,type InstallerMessage} from './message';

function CopyBox({value,initial=false}:{value:string;initial?:boolean}) {
  const ref=useRef<HTMLTextAreaElement>(null);
  const [status,setStatus]=useState<'idle'|'copied'|'selected'>('idle');
  useEffect(()=>{
    if(status==='idle') return;
    const timer=window.setTimeout(()=>setStatus('idle'),6000);
    return ()=>clearTimeout(timer);
  },[status]);
  function selectAll() {
    if(!ref.current) return;
    ref.current.focus({preventScroll:true});
    ref.current.select();
    ref.current.setSelectionRange(0,value.length);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      selectAll();
      try {setStatus(document.execCommand('copy')?'copied':'selected');}
      catch {setStatus('selected');}
    }
  }
  return <div className={initial?'message-box coordination':'message-box'}>
    <textarea ref={ref} readOnly spellCheck={false} rows={initial?4:7} dir="rtl" aria-label={initial?'پیام هماهنگی':'پیام نصب برای پشتیبان هاست'} value={value} onClick={selectAll} onFocus={e=>e.currentTarget.select()}/>
    <button type="button" className={initial?'js-copy outline-btn':'js-copy gold-btn'} onClick={copy}>
      {status==='copied'?<><Check size={18}/>کپی شد</>:<><Copy size={18}/>{initial?'کپی پیام هماهنگی':'کپی پیام نصب'}</>}
    </button>
    <small role="status">{status==='selected'?'متن انتخاب شد. آن را نگه دارید و «کپی» را بزنید.':status==='copied'?'حالا متن را در گفت‌وگوی خصوصی هاست بچسبانید.':'برای کپی دستی، متن را نگه دارید و «انتخاب همه» را بزنید.'}</small>
  </div>;
}

export function Coordinate() {
  return <section className="coordination-part" id="arrange" aria-labelledby="coordination-title">
    <h2 id="coordination-title"><MessageCircle size={23}/>هماهنگی با پشتیبان</h2>
    <p>این پیام را پیش از ساخت لینک در چت هاست بفرستید.</p>
    <CopyBox value={readinessMessage} initial/>
  </section>;
}

function LinkStatus({data}:{data:InstallerMessage}) {
  const [state,setState]=useState<Report>(data);
  const [issue,setIssue]=useState('');
  const [cancelling,setCancelling]=useState(false);
  const [deadline,setDeadline]=useState(()=>Date.now()+data.secondsLeft*1000);
  const [now,setNow]=useState(()=>Date.now());
  const pending=isPending(state.phase);
  const waiting=state.phase==='waiting';
  const remaining=Math.max(0,Math.ceil((deadline-now)/1000));
  const time=persianDigits([Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':'));
  useEffect(()=>{
    if(!waiting) return;
    const refresh=window.setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(refresh);
  },[waiting]);
  useEffect(()=>{
    if(!pending||cancelling) return;
    let stopped=false;
    let timer=0;
    async function check() {
      if(stopped) return;
      try {
        const res=await fetch('/delivery/locked',{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Classic-Request':'1'},body:JSON.stringify({action:'status',id:data.id})});
        if(!res.ok) throw Error('status');
        const next:Report=await res.json();
        if(stopped) return;
        setIssue('');
        setState(next);
        if(next.phase==='waiting') setDeadline(Date.now()+next.secondsLeft*1000);
      } catch {if(!stopped)setIssue('وضعیت دریافت فعلاً مشخص نیست. نتیجه را از پشتیبان بپرسید.');}
      if(!stopped) timer=window.setTimeout(check,3200);
    }
    timer=window.setTimeout(check,2400);
    return ()=>{stopped=true;clearTimeout(timer);};
  },[pending,cancelling,data.id]);
  async function stop() {
    if(cancelling) return;
    setCancelling(true);
    try {
      const res=await fetch(messagePath,{method:'POST',cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json'},body:new URLSearchParams({action:'cancel',id:data.id})});
      if (!res.ok) throw Error('cancel');
      setState(await res.json());setIssue('');
    } catch {setIssue('لغو انتقال تأیید نشد. پیام را برای کسی نفرستید.');}
    finally {setCancelling(false);}
  }
  return <div className="provider-result">
    {waiting && remaining>0 ? <>
      <div className="provider-clock"><Clock3 size={17}/>مهلت شروع دریافت<bdi dir="ltr">{time}</bdi></div>
      <h1>پیام نصب <span className="gold-text">آماده است</span></h1>
      <p>متن زیر را فقط برای پشتیبان مورد اعتماد هاست بفرستید. لینک یک‌بارمصرف را خودتان باز نکنید.</p>
      <CopyBox value={data.message}/>
    </>:<div className="provider-end" role="status">
      {pending ? <LoaderCircle size={34} className="spinner"/> : state.phase==='sent'?<CircleCheck size={40}/>:<Info size={35}/>}
      <h1>{state.phase==='sent'?'فایل تحویل داده شد':state.phase==='cancelled'?'انتقال لغو شد':state.phase==='failed'?'ارتباط قطع شد':state.phase==='receiving'?'در حال انتقال فایل…':'مهلت لینک تمام شد'}</h1>
      <p>{state.phase==='sent'?'این به معنی دریافت فایل است، نه نصب سایت. نصب را با پشتیبان بررسی کنید. پس از راه‌اندازی، کلید مدیر در پوشهٔ خصوصی هاست ساخته می‌شود.':state.phase==='receiving'?'تا پایان دریافت، این صفحه را نبندید.':'اگر پشتیبان هنوز فایل را نگرفته، فقط وقتی آماده است پیام تازه بسازید.'}</p>
      {(!pending||waiting)&&<a className="outline-btn" href="/delivery"><RefreshCw size={16}/>بازگشت به صفحهٔ تحویل</a>}
    </div>}
    <Notice error={issue}/>
    {pending && <button className="stop-installer" type="button" onClick={stop} disabled={cancelling}>{cancelling?'در حال لغو…':'لغو انتقال'}</button>}
  </div>;
}

export function ProviderForm({ticket}:{ticket:string}) {
  const [result,setResult]=useState<InstallerMessage|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const starting=useRef(false);
  const job=useRef<AbortController|null>(null);
  useEffect(()=>()=>job.current?.abort(),[]);

  // Enhance the same HTML form when scripts work but browser downloads or
  // native form navigation are disabled by the containing application.
  async function start(event:MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if(starting.current || result) return;
    starting.current=true;setBusy(true);setError('');
    const controller=new AbortController();
    job.current=controller;
    const timeout=window.setTimeout(()=>controller.abort(),35000);
    try {
      const res=await fetch(messagePath,{method:'POST',cache:'no-store',credentials:'same-origin',signal:controller.signal,
        headers:{Accept:'application/json'},body:new URLSearchParams({consent:approval,ticket})});
      const data=await res.json();
      if(!res.ok||!data.message) {
        setError(data.error||'پیام ساخته نشد. از مسیر فایل پروژه استفاده کنید.');return;
      }
      setResult(data);
    } catch {setError('پیام ساخته نشد. فایل نصب در پوشهٔ downloads پروژه هم موجود است.');}
    finally {clearTimeout(timeout);starting.current=false;setBusy(false);}
  }
  if(result) return <LinkStatus data={result}/>;
  return <div className="provider-intro">
    <div className="delivery-kicker"><ShieldCheck size={18}/>تحویل به پشتیبانی هاست<i/></div>
    <h1 id="delivery-title">نصب سایت <span className="gold-text">بدون دانلود</span></h1>
    <p>وقتی پشتیبان هاست آنلاین است، پیام نصب را بسازید و برایش بفرستید. فایل را او دریافت می‌کند، نه گوشی شما.</p>
    <form method="post" action={messagePath} className="release-actions provider-actions">
      <input name="ticket" value={ticket} type="hidden"/>
      <input name="consent" value={approval} type="hidden"/>
      {error ? <a className="gold-btn" href="/delivery"><RefreshCw size={18}/>تازه‌سازی فرم</a> : <button className="gold-btn" type="submit" aria-describedby="provider-privacy" onClick={start} disabled={busy}>
        {busy?<><LoaderCircle size={19} className="spinner"/>در حال آماده‌سازی…</>:<><Send size={20}/>ساخت پیام نصب</>}
      </button>}
      <a className="steps-link" href="#arrange"><MessageCircle size={18}/>متن هماهنگی</a>
    </form>
    <div className="provider-privacy" id="provider-privacy"><Clock3 size={16}/><p>با ساخت پیام، لینک یک‌بارمصرف ۵ دقیقه‌ای برای انتقال فایل نصب رمزدار از طریق <bdi>ppng.io</bdi> ساخته می‌شود. کلید مدیر در پیام نیست.</p></div>
    {error && <Notice error={error}/>}
    <div className="release-shortcuts"><a href="#download-help" className="install-jump"><FolderOpen size={16}/>فایل‌های پروژه</a><a href="#personal" className="install-jump">دریافت شخصی<ArrowDown size={15}/></a></div>
  </div>;
}
