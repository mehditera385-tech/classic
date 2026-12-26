"use client";

import { useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronLeft, Copy, HardDrive, Headset, Server } from 'lucide-react';
import { Modal } from '@/components/dialog';
import { persianDigits } from '@/lib/store';

const supportText = 'سلام، برای سایت کلاسیک درب یک بستهٔ آمادهٔ Next.js Standalone دارم. لطفاً بررسی کنید هاست من لینوکس x64 با glibc 2.28 یا جدیدتر و SSE4.2، اجرای Node.js نسخهٔ ۲۲ یا ۲۴، و اتصال به PostgreSQL ۱۵ یا بالاتر دارد. پوشهٔ برنامه classic-door خارج از public_html، فایل شروع app.js و آدرس برنامه ریشهٔ دامنه است. وابستگی‌ها همراه بسته‌اند و Build یا نصب npm نیاز نیست. لطفاً یک دیتابیس خالی اختصاصی با دسترسی ساخت جدول و شِما بسازید و DATABASE_URL را در متغیرهای خصوصی برنامه تنظیم کنید. لطفاً DNS مناسب هاست را بفرمایید و پس از تأیید دامنه، اتصال دامنه، گواهی SSL و هدایت HTTP به HTTPS را انجام دهید. حد مجاز درخواست حداقل ۷ مگابایت باشد. لطفاً اطلاعات محرمانه را در تیکت ننویسید.';

export function HostMessage() {
  const [open,setOpen]=useState(false);
  const [state,setState]=useState<'idle'|'copied'|'manual'>('idle');
  const field=useRef<HTMLTextAreaElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(supportText);
      setState('copied');
    } catch {
      field.current?.focus();
      field.current?.select();
      try {setState(document.execCommand('copy') ? 'copied' : 'manual');}
      catch {setState('manual');}
    }
  }
  return <>
    <button type="button" className="provider-link" onClick={()=>{setOpen(true);setState('idle');}}>
      <Headset size={21}/><span>مشخصات فنی برای پشتیبانی</span><ChevronLeft size={18}/>
    </button>
    {open && <Modal title="پیام به پشتیبانی هاست" className="provider-modal" close={()=>setOpen(false)}>
      <p>برای بررسی سازگاری هاست، این متن را در تیکت پشتیبانی کپی کنید.</p>
      <textarea aria-label="متن تیکت" readOnly value={supportText} rows={9} ref={field} onFocus={e=>e.target.select()}/>
      <button className="gold-btn" type="button" onClick={copy}>{state==='copied'? <><Check size={18}/>کپی شد</> : <><Copy size={18}/>کپی متن</>}</button>
      {state==='manual' && <p role="status">متن انتخاب شده است. از گزینهٔ «کپی» گوشی یا مرورگر استفاده کنید.</p>}
    </Modal>}
  </>;
}
const dns = <p>پس از تأیید دامنه، نام‌سرورهای اعلام‌شده توسط هاست را تنظیم کنید یا در DNS فعلی، رکوردهای ارائه‌دهنده را بگذارید. معمولاً رکورد <bdi>A</bdi> دامنه به IP عمومی هاست و <bdi>CNAME</bdi> برای <bdi>www</bdi> به نام اصلی اشاره می‌کند. بعد از انتشار DNS، گواهی SSL و انتقال به HTTPS را فعال کنید.</p>;
const owner = <>
  <p>سایت را با HTTPS باز کنید و در انتهای نشانی دامنه <code>/daftar-kd</code> بگذارید. اگر پشتیبان نصب را انجام داده یا نسخهٔ ساده را نصب کرده‌اید، کلید را از فایل <code>private/owner-key.txt</code> در پوشهٔ خصوصی برنامه بردارید. برای بستهٔ شخصی از <code>ADMIN-KEY.txt</code> همان بسته استفاده کنید.</p>
  <p>کلید یک‌بارمصرف تا ۱۴ روز از اولین اجرای موفق معتبر است. با آن، نام کاربری و رمز اختصاصی بسازید و ورود دومرحله‌ای را فعال کنید. دانلود مجدد کلید نصب قبلی را تغییر نمی‌دهد.</p>
</>;
const hostSteps:[string,ReactNode][] = [
  ['بارگذاری و استخراج فایل',<><p>در روش پشتیبانی، دریافت و نصب با پشتیبان است. در نصب شخصی فقط فایل <bdi>classic-door-host.zip</bdi> را در پوشهٔ خصوصی هاست، <strong>خارج از <bdi>public_html</bdi></strong>، استخراج کنید.</p><p>هاست باید لینوکس <bdi>x64</bdi> با <bdi>Node.js 22</bdi> یا <bdi>24</bdi> و <bdi>PostgreSQL</bdi> داشته باشد. هاست فقط PHP کافی نیست.</p></>],
  ['ساخت پایگاه داده و اجرای برنامه',<><p>یک بانک خالی PostgreSQL با کاربر اختصاصی دارای مجوز ساخت جدول و شِما بسازید. در قسمت <bdi>Setup Node.js App</bdi> یا <bdi>Application Manager</bdi>، برنامه را با این تنظیمات ثبت کنید:</p>
    <dl className="host-details"><div><dt>حالت اجرا</dt><dd>Production</dd></div><div><dt>پوشهٔ برنامه</dt><dd>classic-door</dd></div><div><dt>فایل شروع</dt><dd>app.js</dd></div><div><dt>مسیر دامنه</dt><dd>/</dd></div></dl>
    <p>مقدار <code>DATABASE_URL</code> را در تنظیمات خصوصی هاست وارد کنید و برنامه را مجدداً راه‌اندازی کنید. اگر پنل فقط نام بانک و رمز می‌دهد، راهنمای آفلاین را ببینید. ساخت جدول‌ها خودکار است و نیازی به نصب مجدد بسته‌ها نیست.</p></>],
  ['اتصال دامنه و فعال‌سازی SSL',dns],
  ['بررسی سایت و فعال‌سازی مدیر',owner],
];
const vpsSteps:[string,ReactNode][] = [
  ['آماده‌سازی سرور و فایل‌ها',<p key="vps-setup">روی سرور لینوکسی <bdi>x64</bdi> با <bdi>Docker Compose v2</bdi>، <bdi>Bash</bdi> و <bdi>OpenSSL</bdi>، فقط فایل <bdi>classic-door-host.zip</bdi> را از بسته بردارید و در پوشه‌ای خصوصی استخراج کنید. برگهٔ کلید را به سرور منتقل نکنید. درگاه‌های ۸۰ و ۴۴۳ باید آزاد باشند. این روش PostgreSQL را هم اجرا می‌کند.</p>],
  ['اتصال دامنه به سرور',<p key="vps-dns">بعد از تأیید دامنه، رکورد <bdi>A</bdi> ریشه را روی IP عمومی سرور و رکورد <bdi>www</bdi> را روی همین مقصد تنظیم کنید. قبل از نصب، انتشار DNS را بررسی کنید.</p>],
  ['اجرای نصب‌کنندهٔ سرور',<><p>در ترمینال خصوصی سرور وارد پوشهٔ <code>classic-door</code> شوید و <code>bash install.sh</code> را اجرا کنید. نام دامنه را بدون <bdi>www</bdi> و پروتکل وارد کنید. دریافت گواهی به‌صورت خودکار با Caddy انجام می‌شود.</p><p>برای گرفتن نسخهٔ پشتیبان از بانک می‌توانید از <code>bash backup.sh</code> استفاده کنید. تنظیمات داخل پوشهٔ <bdi>private</bdi> را محرمانه نگه دارید.</p></>],
  ['بررسی سایت و فعال‌سازی مدیر',owner],
];

export function Steps() {
  const [server,setServer] = useState(false);
  const [current,setCurrent] = useState(0);
  function switchMode(value:boolean) {
    if (server===value) return;
    setServer(value);
    setCurrent(0);
  }
  return <section className="install-panel" aria-labelledby="guide-title" id="install">
    <div className="instructions-head">
      <h2 id="guide-title">مراحل نصب</h2>
      <div className="hosting-modes" role="group" aria-label="نوع هاست">
        <button type="button" aria-pressed={!server} onClick={()=>switchMode(false)}><HardDrive size={17}/><span>هاست <bdi>Node.js</bdi></span></button>
        <button type="button" aria-pressed={server} onClick={()=>switchMode(true)}><Server size={16}/>سرور مجازی</button>
      </div>
    </div>
    <div className="install-list">
      {(server?vpsSteps:hostSteps).map(([label,content],index)=><div className="install-step" key={label}>
        <h3><button onClick={()=>setCurrent(index===current?-1:index)} type="button" aria-expanded={current===index} aria-controls={`step-${index}`}>
          <span>{persianDigits(index+1)}</span>{label}<ChevronDown size={19}/></button></h3>
        <div id={`step-${index}`} hidden={current!==index} className="step-body">{content}</div>
      </div>)}
    </div>
  </section>;
}
