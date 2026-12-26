import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Eye, FileStack, Files, FolderOpen, Images, Layers, ListTree, PackageOpen, ShieldCheck } from 'lucide-react';
import '@fontsource-variable/jetbrains-mono';
import { getSnapshot } from './catalog';
import { Book, Importer } from './collection';
import { colorize } from './highlight';
import { SourceReader } from './reader';
import { Guide, GitMark } from './guide';
import { fa, root, address } from './manifest';
import { collectionBody, markdown } from './text';
import './source.css';

export const dynamic='force-dynamic';
export const runtime='nodejs';
export const metadata={
  title:'کدهای پروژه | کلاسیک درب',
  description:'مرور متن کامل فایل‌های سایت و انتقال به مخزن شخصی گیت‌هاب',
  robots:{index:false,follow:false,nocache:true},
};
const headings = {
  file:['کدهای پروژه','مسیر و کد هر فایل را به‌ترتیب کپی کنید و در گیت‌هاب قرار دهید.'],
  book:['همهٔ کدها','متن کامل فایل‌ها به ترتیب، با مسیرها و بلوک‌های جداگانه.'],
  quick:['انتقال یک‌جا','پروژه را با یک فایل متنی در گیت‌هاب یا رایانهٔ خودتان بازسازی کنید.'],
  images:['بازسازی تصاویر','عکس‌های اصلی را با نام، مسیر و فرمت درست از متن بسازید.'],
  help:['راهنمای گیت‌هاب','انتقال دستی یا یک‌جای نسخهٔ قابل نصب، بدون دانلود فایل فشرده.'],
};
type Props={searchParams:Promise<{view?:string;file?:string}>};
export default async function SourcePage({searchParams}:Props){
  const [snapshot,query]=await Promise.all([getSnapshot(),searchParams]);
  if(!snapshot) notFound();
  const {files,revision}=snapshot;
  const selected=Number(query.file ?? '1');
  const view=query.view==='book'||query.view==='help'||query.view==='quick'||query.view==='images'?query.view:'file';
  if(!Number.isInteger(selected)||selected<1||selected>files.length) notFound();
  const item=files[selected-1];
  const list=files.map(f=>f.meta);
  const images=files.filter(file=>file.meta.image).length;
  const text=(view==='quick'||view==='images')?collectionBody(files,view):'';
  const back=address(selected);
  return <div className="s-area" id="top">
    <header className="s-top"><div className="s-frame">
      <Link href={root} className="s-brand" prefetch={false}><Image src="/emblem.svg" width={52} height={49} unoptimized alt=""/><strong className="gold-text">کلاسیک درب</strong></Link>
      <nav aria-label="دسترسی سریع">
        <Link href="/?preview=store" prefetch={false} className="s-site-link"><Eye size={18}/>مشاهده سایت</Link>
        <Link href={root+'/archive'} prefetch={false} className="s-host-link"><PackageOpen size={18}/>دریافت ZIP</Link>
        <Link href={root+'?view=help&file='+selected} aria-current={view==='help'?'page':undefined} className="s-help" prefetch={false}><GitMark/><span>راهنمای گیت‌هاب</span></Link>
      </nav>
    </div></header>
    <main className="s-frame s-main">
      <div className="s-intro">
        <div className="s-title-block">
          <div><h1>{headings[view][0]}</h1><span className="s-count">{fa(view==='images'?images:files.length)} فایل</span></div>
          <p>{headings[view][1]}</p>
        </div>
        <div className="s-actions">
          {view!=='file' && <Link href={back} className="s-soft" prefetch={false}><ChevronRight size={17}/>فایل‌به‌فایل</Link>}
          {view==='file' && <Link href={root+'?view=book&file='+selected} className="s-soft" prefetch={false}><Files size={18}/>همهٔ کدها</Link>}
          {view==='quick' ? <Link href={root+'?view=images&file='+selected} className="s-outlined" prefetch={false}><Images size={18}/>فقط تصاویر</Link> :
            <Link href={root+'?view=quick&file='+selected} className="s-outlined" prefetch={false}><Layers size={18}/>انتقال یک‌جا</Link>}
        </div>
      </div>
      <noscript>
        <style>{`.s-area .s-script{display:none!important}.s-area .s-editor-bar{min-height:51px}`}</style>
        <p className="s-no-js">برای کپی دستی، متن داخل بلوک را انتخاب کنید. <a href={root+'/plain?file='+selected}>متن سادهٔ فایل</a> · <a href={root+'/plain?view=book'}>تمام کدها با مسیر</a></p>
      </noscript>
      {view==='file' && <SourceReader list={list} revision={revision} selected={selected} body={item.body} html={colorize(item.body,item.meta.syntax)}/>}
      {view==='book' && <Book revision={revision} files={files.map(({meta,body})=>({meta,body}))} header={markdown([])+'\n'}/>}
      {(view==='quick'||view==='images') && <Importer key={view} images={view==='images'} count={view==='images'?images:files.length} text={text} bytes={Buffer.byteLength(text)}/>}
      {view==='help' && <Guide count={files.length} images={images}/>}
      <div className="s-after">
        <span><ShieldCheck size={15}/>نسخهٔ قابل نصب، بدون رمزها و اطلاعات شخصی</span>
        <div><a href={root+'/plain?view=book'}><FileStack size={15}/>متن کامل Markdown</a><Link prefetch={false} href="/delivery"><FolderOpen size={15}/>تحویل و نصب</Link></div>
      </div>
      {view==='file' && <nav className="s-small-nav" aria-label="مسیرهای دیگر"><Link href={root+'?view=book'} prefetch={false}><ListTree size={16}/>همهٔ کدها</Link><Link href={root+'?view=images'} prefetch={false}><Images size={16}/>بازسازی تصاویر</Link></nav>}
    </main>
  </div>;
}
