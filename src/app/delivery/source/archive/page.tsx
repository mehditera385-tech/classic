import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowUpLeft, Check, ChevronLeft, CodeXml, FileArchive, Files, FolderOpen, ShieldCheck} from 'lucide-react';
import {artifacts} from '../../files';
import {getSnapshot} from '../catalog';
import {fa,root} from '../manifest';
import {ArchiveLink} from './save';
import '../../locked/panel.css';
import './archive.css';

export const dynamic='force-dynamic';
export const runtime='nodejs';
export const metadata={title:'دریافت فایل پروژه | کلاسیک درب',robots:{index:false,follow:false,nocache:true}};

export default async function ArchivePage() {
  const [catalog,snapshot]=await Promise.all([artifacts(),getSnapshot()]);
  if(!catalog || !snapshot)notFound();
  const {filename,bytes}=catalog.source;
  const size=(bytes/1048576).toLocaleString('fa-IR',{maximumFractionDigits:2});
  return <div className="archive-screen">
    <header className="archive-header">
      <div className="archive-inside">
        <div className="archive-wordmark"><Image src="/emblem.svg" alt="" width={49} height={48} unoptimized/><b className="gold-text">کلاسیک درب</b></div>
        <nav aria-label="پیوندهای پروژه"><Link href={root} prefetch={false}><CodeXml size={18}/>فهرست فایل‌ها</Link><i/>
        <Link href="/?preview=store" prefetch={false}>مشاهدهٔ سایت<ArrowUpLeft size={17}/></Link></nav>
      </div>
    </header>
    <main className="archive-main">
      <section className="archive-card" aria-labelledby="archive-title">
        <div className="archive-picture"><Image src="/images/entrance.jpg" alt="درب ورودی مشکی با نقش‌های طلایی" width={1248} height={832} fetchPriority="high" unoptimized/></div>
        <div className="archive-writing">
          <div className="archive-ready"><Check size={15} strokeWidth={2.6}/>آمادهٔ دریافت</div>
          <h1 id="archive-title">پروژهٔ <span className="gold-text">کلاسیک درب</span></h1>
          <p>همهٔ فایل‌های سایت، پنل مدیریت، سرور و تصاویر با نام و پوشه‌بندی اصلی در یک فایل ZIP.</p>
          <div className="archive-item">
            <span><FileArchive size={27} strokeWidth={1.6}/></span>
            <div><bdi dir="ltr">{filename}</bdi><small><Files size={14}/>{fa(snapshot.files.length)} فایل <i/> {size} مگابایت</small></div>
          </div>
          <ArchiveLink name={filename}/>
        </div>
      </section>
      <div className="archive-baseline">
        <p><ShieldCheck size={16}/>سلامت فایل‌ها بررسی شده است.</p>
        <Link prefetch={false} href={root+'?view=help'}><FolderOpen size={16}/>راهنمای گیت‌هاب<ChevronLeft size={14}/></Link>
      </div>
    </main>
  </div>;
}
