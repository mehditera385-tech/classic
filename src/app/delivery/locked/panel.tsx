"use client";

import {useEffect, useRef, useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import {Check, CheckCircle2, ClipboardCopy, Clock3, Copy, Eye, EyeOff, FileArchive, Info, LockKeyhole, QrCode, RefreshCw, ShieldCheck, Square} from 'lucide-react';
import {Modal, Notice, Spinner} from '@/components/dialog';
import {errorText, request} from '@/lib/client';
import {persianDigits} from '@/lib/store';
import {consent,sourceConsent,sourceProtectedName,isPending,protectedName,waitSeconds,type Phase,type Report,type Transfer} from './protocol';

const endpoint='/delivery/locked';
const timerText=(seconds:number)=>persianDigits([Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':'));

type Active = Transfer & {phase:Phase;deadline:number};
function withDeadline(data:Transfer & Report):Active {
  return {...data,deadline:Date.now()+Math.max(data.secondsLeft,0)*1000};
}

function CopyValue({text,label,secret=false}:{text:string;label:string;secret?:boolean}) {
  const ref=useRef<HTMLInputElement>(null);
  const [visible,setVisible]=useState(!secret);
  const [state,setState]=useState<'idle'|'copied'|'manual'>('idle');
  const timeout=useRef<number|undefined>(undefined);
  useEffect(()=>()=>window.clearTimeout(timeout.current),[]);
  function select() {
    if (!ref.current) return;
    ref.current.focus({preventScroll:true});
    ref.current.select();
    ref.current.setSelectionRange(0,text.length);
  }
  async function copy() {
    let copied=false;
    try {
      if (window.isSecureContext && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied=true;
      }
    } catch { /* Cross-origin frames may not have clipboard access. */ }
    if(!copied){
      if (secret) setVisible(true);
      const field=ref.current;
      if(field) {
        field.type='text';
        select();
        try {copied=document.execCommand('copy');} catch {copied=false;}
      }
    }
    setState(copied?'copied':'manual');
    if (copied) {
      window.clearTimeout(timeout.current);
      timeout.current=window.setTimeout(()=>setState('idle'),2600);
    }
  }
  return <div className="take-value">
    <div className="take-line">
      <input type={visible?'text':'password'} dir="ltr" readOnly autoComplete="off" aria-label={label} value={text} ref={ref} onClick={select} onFocus={e=>e.target.select()}/>
      {secret && <button aria-label={visible?'پنهان کردن رمز':'نمایش رمز'} type="button" className="icon-btn" onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button>}
      <button className="take-copy" type="button" onClick={copy} aria-live="polite">{state==='copied'?<><Check size={16}/>کپی شد</>:<><Copy size={16}/>کپی {label}</>}</button>
    </div>
    {state==='manual' && <p className="take-manual" role="status">{label} را انتخاب کردم. آن را نگه دارید و «کپی» را بزنید.</p>}
  </div>;
}
function ActiveLink({data,stop,stopping,forget,sourceOnly}:{data:Active;sourceOnly:boolean;stop:()=>void;stopping:boolean;forget:()=>void}) {
  const [now,setNow]=useState(()=>Date.now());
  const waiting=data.phase==='waiting';
  const pending=isPending(data.phase);
  const remaining=Math.min(waitSeconds,Math.max(0,Math.ceil((data.deadline-now)/1000)));
  useEffect(()=>{
    if(!waiting) return;
    const tick=window.setInterval(()=>setNow(Date.now()),1000);
    return ()=>window.clearInterval(tick);
  },[waiting]);
  const sent=data.phase==='sent';
  return <div className="handoff-result">
    {waiting && remaining>0 ? <>
      <div className="handoff-count"><Clock3 size={17}/>زمان باقی‌مانده برای شروع دانلود<bdi dir="ltr">{timerText(remaining)}</bdi></div>
      <div className="handoff-qr"><QRCodeSVG value={data.url} size={174} level="M" marginSize={4} title="اسکن برای دریافت یک‌بارهٔ فایل"/></div>
      <p>لینک را کپی و در نوار آدرس مرورگر باز کنید، یا کد را با دوربین گوشی دیگری اسکن کنید. لینک را برای کسی نفرستید.</p>
      <CopyValue text={data.url} label="لینک"/>
    </> : <div role="status" className="handoff-state">
      {pending?<Spinner/>:sent?<CheckCircle2 size={22}/>:<Info size={22}/>}
      <div><strong>{sent?'ارسال فایل تمام شد':waiting?'بررسی مهلت دریافت…':data.phase==='receiving'?'در حال انتقال فایل…':data.phase==='cancelled'?'انتقال لغو شد':data.phase==='expired'?'مهلت لینک تمام شد':'ارتباط با سرویس قطع شد'}</strong>
      <p>{pending?'لطفاً این صفحه را باز نگه دارید.':sent?'پوشهٔ دانلودها را بررسی کنید. لینک دیگر قابل استفاده نیست.':'اگر فایل به دستتان نرسیده، می‌توانید لینک تازه بسازید.'}</p></div>
    </div>}
    {data.phase!=='cancelled' && <div className="handoff-secret">
      <h3><LockKeyhole size={16}/>رمز باز کردن ZIP</h3>
      <CopyValue text={data.passphrase} label="رمز" secret/>
      <p>این رمز را قبل از بستن صفحه نگه دارید. فایل را با <bdi>7-Zip</bdi> یا <bdi>RAR</bdi> باز کنید. {sourceOnly?'این رمز فقط برای باز کردن ZIP است.':'کلید مدیر داخل فایل است.'}</p>
    </div>}
    {pending ? <button type="button" className="cancel-handoff" disabled={stopping} onClick={stop}><Square size={13}/>{stopping?'در حال لغو…':'لغو انتقال'}</button>
      : <button type="button" onClick={forget} className="outline-btn"><RefreshCw size={16}/>{data.phase==='cancelled'?'بازگشت':'حذف رمز از صفحه و شروع دوباره'}</button>}
  </div>;
}

export function OneTimeLink({sourceOnly=false}:{sourceOnly?:boolean}) {
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [stopping,setStopping]=useState(false);
  const [error,setError]=useState('');
  const [data,setData]=useState<Active|null>(null);
  const starting=useRef(false);
  const id=data?.id;
  const pending=!!data && isPending(data.phase);
  const active=id && pending;

  useEffect(()=>{
    if(!active) return;
    let cancelled=false;
    let timer=0;
    let checking=false;
    async function poll() {
      if (checking || cancelled) return;
      checking=true;
      window.clearTimeout(timer);
      try {
        const status=await request<Report>(endpoint,{action:'status',id});
        if (cancelled) return;
        setData(old=>old?.id===id && old && isPending(old.phase) ? withDeadline({...old,...status}):old);
        setError('');
      } catch {
        if(!cancelled) setError('وضعیت انتقال در دسترس نیست. صفحه را نبندید؛ دوباره بررسی می‌کنیم.');
      } finally {
        checking=false;
        if(!cancelled) timer=window.setTimeout(poll,2500);
      }
    }
    function onView() {if(!document.hidden) void poll();}
    timer=window.setTimeout(poll,1800);
    document.addEventListener('visibilitychange',onView);
    return ()=>{cancelled=true;window.clearTimeout(timer);document.removeEventListener('visibilitychange',onView);};
  },[active,id]);

  async function start() {
    if(starting.current || data) return;
    starting.current=true;
    setBusy(true);setError('');
    try {
      const created=await request<Transfer & Report>(endpoint,sourceOnly?{action:'source',consent:sourceConsent}:{action:'open',consent});
      setData(withDeadline(created));
    } catch (e) {setError(errorText(e));}
    finally {setBusy(false);starting.current=false;}
  }
  async function stop() {
    if(stopping || !data) return;
    setStopping(true);setError('');
    try {
      const status=await request<Report>(endpoint,{action:'stop',id:data.id});
      setData(withDeadline({...data,...status}));
    } catch(e) {setError(errorText(e));}
    finally {setStopping(false);}
  }
  return <>
    <button type="button" className="file-link handoff-launch" aria-haspopup="dialog" onClick={()=>setOpen(true)}>
      {busy?<Spinner/>:<QrCode size={21} strokeWidth={2.3}/>}
      {busy?'در حال آماده‌سازی…':data?pending?'نمایش لینک و رمز':'وضعیت دریافت':'دریافت با لینک یا QR'}
    </button>
    {open && <Modal className="handoff-modal" title="دریافت در مرورگر" close={()=>setOpen(false)}>
      {data ? <ActiveLink data={data} sourceOnly={sourceOnly} stop={stop} stopping={stopping} forget={()=>{setData(null);setError('');}}/> :
        <div className="handoff-start">
          <div className="handoff-title"><span><FileArchive size={23}/></span><div><b>{sourceOnly?'فایل‌های پروژهٔ کلاسیک درب':'بستهٔ کامل کلاسیک درب'}</b><bdi dir="ltr">{sourceOnly?sourceProtectedName:protectedName}</bdi></div></div>
          <p>اگر دانلود در پیش‌نمایش کار نمی‌کند، لینک یک‌بارمصرف بسازید. آن را در مرورگر خودتان باز کنید یا با گوشی اسکن کنید.</p>
          <div className="handoff-consent"><ShieldCheck size={20}/><p>با انتخاب «ساخت لینک موقت»، فایل رمزگذاری‌شده از سرویس واسط <bdi>ppng.io</bdi> عبور می‌کند. رمز ZIP فقط به شما نمایش داده می‌شود و برای واسط ارسال نمی‌شود.</p></div>
          <p className="handoff-detail">۵ دقیقه برای شروع دانلود وقت دارید. برای باز کردن ZIP رمزدار از <bdi>7-Zip</bdi> یا <bdi>RAR</bdi> استفاده کنید.</p>
          <button type="button" className="gold-btn" disabled={busy} onClick={start}>{busy?<><Spinner/>در حال آماده‌سازی لینک…</>:<><QrCode size={19}/>ساخت لینک موقت</>}</button>
          <button type="button" className="handoff-back" onClick={()=>setOpen(false)}>{busy?'بستن پنجره':'بازگشت'}</button>
        </div>}
      <Notice error={error}/>
    </Modal>}
  </>;
}

export function FileLocation() {
  return <a className="install-jump" href="#download-help"><ClipboardCopy size={16}/>مسیر فایل در پروژه</a>;
}
