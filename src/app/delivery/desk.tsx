import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, ChevronDown, CodeXml, Eye, FileArchive, FolderOpen, KeyRound, LayoutDashboard, LockKeyhole } from 'lucide-react';
import { DownloadFile } from './download';
import { HostMessage, Steps } from './steps';
import { Coordinate, ProviderForm } from './provider/form';
import { issueTicket } from './provider/request';
import type {Artifacts} from './files';

function formatSize(size:number) {
  const small = size < 1048576;
  const count = (size / (small ? 1024 : 1048576)).toLocaleString('fa-IR',{maximumFractionDigits:small ? 0 : 1});
  return count + (small ? ' کیلوبایت' : ' مگابایت');
}

export function DeliveryDesk({files}:{files:Artifacts}) {
  const size=formatSize(files.host.bytes+files.source.bytes+files.guide.bytes);
  return <div className="delivery-desk">
    <header className="delivery-nav">
      <div className="delivery-wrap">
        <div className="delivery-brand">
          <Image unoptimized width={59} height={57} src="/emblem.svg" alt=""/>
          <strong className="gold-text">کلاسیک درب</strong>
        </div>
        <nav aria-label="پیش‌نمایش‌ها">
          <Link prefetch={false} href="/delivery/source"><CodeXml size={19}/><span>متن کدها</span></Link>
          <i aria-hidden="true"/>
          <Link prefetch={false} href="/?preview=store"><Eye size={19}/><span>مشاهده سایت</span></Link>
          <i aria-hidden="true"/>
          <a href="/previews/admin.html"><LayoutDashboard size={18}/><span>پیش‌نمایش ادمین</span></a>
        </nav>
      </div>
    </header>
    <main>
      <section className="delivery-hero" aria-label="تحویل فایل نصب به پشتیبان">
        <div className="delivery-photo"><Image width={1248} height={832} unoptimized fetchPriority="high" src="/images/entrance.jpg" alt="ورودی با درب مشکی و طلایی کلاسیک درب"/></div>
        <div className="delivery-wrap"><div className="delivery-copy"><ProviderForm ticket={issueTicket()}/></div></div>
      </section>
      <div className="delivery-wrap provider-tools">
        <Coordinate/>
        <section className="project-path" id="download-help" aria-labelledby="location-heading">
          <h2 id="location-heading"><FolderOpen size={23}/>فایل نصب داخل پروژه</h2>
          <p>اگر در منوی خود پروژه گزینهٔ «فایل‌ها» یا «خروجی پروژه» را دارید، از پوشهٔ <bdi>downloads</bdi> فقط این فایل را بردارید:</p>
          <div className="host-path"><FileArchive size={20}/><code dir="ltr">downloads/classic-door-host.zip</code><small>{formatSize(files.host.bytes)}</small></div>
          <p>همین فایل برای نصب کافی است. کلید مدیر بعد از اولین اجرای موفق در فایل <bdi dir="ltr">private/owner-key.txt</bdi> روی هاست شما ساخته می‌شود.</p>
          <a className="host-instruction" href="#install">راهنمای نصب <ChevronDown size={16}/></a>
        </section>
      </div>
      <div className="delivery-wrap owner-download" id="personal">
        <div>
          <h2>دریافت شخصی بستهٔ کامل</h2>
          <p>برای نگهداری نزد خودتان، نه ارسال به پشتیبانی. این بسته شامل سورس و کلید خصوصی مدیر است.</p>
        </div>
        <DownloadFile files={files} kind="ready" size={size}><span>دانلود مستقیم</span></DownloadFile>
      </div>
      <div className="delivery-wrap install-area">
        <Steps/>
        <aside className="delivery-aside">
          <section className="extra-downloads" aria-labelledby="extra-title">
            <h2 id="extra-title">فایل‌های همراه</h2>
            <details className="key-help" id="owner-card">
              <summary><span className="extra-icon"><KeyRound size={22}/></span><span className="extra-details"><strong>کلید فعال‌سازی مدیر</strong><small>محل کلید برای هر روش نصب</small></span><ChevronDown size={20}/></summary>
              <p>در روش تحویل به هاست و نسخهٔ ساده، کلید در <bdi>private/owner-key.txt</bdi> روی هاست است. در بستهٔ شخصی، فایل <bdi>ADMIN-KEY.txt</bdi> را روی دستگاه خودتان نگه دارید. مدیر را فقط از مسیر <bdi dir="ltr">/daftar-kd</bdi> در دامنهٔ خودتان فعال کنید.</p>
            </details>
            <DownloadFile files={files} kind="guide" size={formatSize(files.guide.bytes)}>
              <span className="extra-icon"><BookOpen size={22}/></span>
              <span className="extra-details"><strong>راهنمای فارسی نصب</strong><small><bdi>HTML</bdi> · {formatSize(files.guide.bytes)}</small></span>
            </DownloadFile>
            <DownloadFile files={files} kind="source" size={formatSize(files.source.bytes)}>
              <span className="extra-icon"><CodeXml size={24}/></span>
              <span className="extra-details"><strong>کد منبع سایت</strong><small><bdi>ZIP</bdi> · {formatSize(files.source.bytes)}</small></span>
            </DownloadFile>
          </section>
          <HostMessage/>
        </aside>
      </div>
    </main>
    <footer className="delivery-wrap delivery-footer"><LockKeyhole size={16}/><p>کلید مدیریت، رمز هاست و خروجی کل پروژه را برای هیچ‌کس نفرستید.</p></footer>
  </div>;
}
