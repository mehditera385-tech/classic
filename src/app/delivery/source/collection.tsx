"use client";

import Link from 'next/link';
import { ArrowUp, CheckCheck, ChevronLeft, ChevronRight, FileText, Image as ImageIcon, Layers, Terminal, BookOpen } from 'lucide-react';
import { CopyButton, Filename, ManualArea } from './controls';
import { address, fa, root, sizeLabel, type Entry } from './manifest';
import { block, programName, splitText } from './text';
import { useMemo, useState } from 'react';
import { useCopied } from './progress';

type Item = {meta:Entry;body:string};
export function Book({files,header,revision}: {files:Item[];header:string;revision:string}) {
  const [at,setAt]=useState(1);
  const copied=useCopied(revision);
  const all=()=>header+files.map(block).join('\n\n')+'\n';
  return <section className="s-book">
    <div className="s-book-bar s-panel">
      <div className="s-book-select s-script"><FileText size={18}/><label htmlFor="jump-file">رفتن به فایل</label>
        <select id="jump-file" dir="ltr" value={at} onChange={event=>{
          const id=Number(event.target.value);
          setAt(id);document.getElementById('code-'+id)?.scrollIntoView({block:'start',behavior:'instant'});
        }}>{files.map(({meta})=><option key={meta.path} value={meta.id}>{meta.id}. {meta.path}</option>)}</select>
      </div>
      <span className="s-book-sub">ترتیب فایل‌ها با فهرست یکسان است.</span>
      <CopyButton styleName="s-primary" label="کپی همه با مسیرها" value={all}/>
    </div>
    <div className="s-book-list">
      {files.map(({meta,body})=><article className="s-panel s-book-part" key={meta.id} id={'code-'+meta.id}>
        <div className="s-part-caption"><span>{fa(meta.id)}. {meta.title}{copied.current.includes(meta.id)&&<CheckCheck className="s-tree-check" size={16} aria-label="کپی شده"/>}</span><Link prefetch={false} href={address(meta.id)}>نمای فایل<ChevronLeft size={14}/></Link></div>
        <div className="s-editor-bar">
          <Filename meta={meta}/>
          <div className="s-tools">
            <CopyButton styleName="s-small-action" value={()=>block({meta,body})} label="کپی بلوک با مسیر"/>
            <CopyButton styleName="s-soft" value={body} label={meta.image?'کپی Base64':'کپی کد'} onCopied={()=>copied.mark(meta.id,true)}/>
          </div>
        </div>
        {meta.image&&<Link href={`${root}?view=images&file=${meta.id}`} className="s-binary-message" prefetch={false}><ImageIcon size={16}/>تصویر به‌صورت متن است. بازسازی تصاویر<ChevronLeft size={15}/></Link>}
        <pre className="s-block-code" dir="ltr" tabIndex={0}><code>{body}</code></pre>
      </article>)}
    </div>
    <a className="s-to-top" href="#top" title="بالاترین قسمت" aria-label="بازگشت به ابتدا"><ArrowUp size={19}/></a>
  </section>;
}

export function Importer({images,text,count,bytes}:{images:boolean;text:string;count:number;bytes:number}) {
  const [part,setPart]=useState<number|null>(null);
  const pieces=useMemo(()=>splitText(text),[text]);
  const name=programName(images);
  const current=part===null?text:pieces[part];
  const command='node '+name;
  return <div className="s-import-grid">
    <section className="s-panel s-import-guide">
      <h2><BookOpen size={21}/>راهنمای انتقال</h2>
      <ol>
        <li><b>مخزن خصوصی بسازید</b>
          <p>در گیت‌هاب یک <bdi>Repository</bdi> خصوصی جدید با <bdi>README</bdi> بسازید. از منوی <bdi>Code</bdi>، بخش <bdi>Codespaces</bdi> را باز کنید و یک محیط جدید بسازید.</p></li>
        <li><b>متن را داخل یک فایل بگذارید</b>
          <p>در ریشهٔ مخزن فایل <bdi>{name}</bdi> را بسازید. «کپی متن» را بزنید، متن را در ویرایشگر بچسبانید و ذخیره کنید. این متن را در ترمینال نچسبانید.</p></li>
        <li><b>فایل‌ها را بسازید</b>
          <p>بعد از بررسی متن، در ترمینال همان پوشه با <bdi>Node.js 22</bdi> یا <bdi>24</bdi> این فرمان را اجرا کنید:</p>
          <div className="s-command" dir="ltr"><Terminal size={15}/><code>{command}</code><CopyButton iconOnly label="کپی فرمان بازسازی" value={command}/></div></li>
        <li><b>تغییرات را ثبت کنید</b>
          <p>بعد از ایجاد {fa(count)} فایل، فایل موقت <bdi>{name}</bdi> را از مخزن بردارید. در <bdi>Source Control</bdi> تغییرات را بررسی، ثبت و به گیت‌هاب ارسال کنید.</p></li>
      </ol>
      <Link href={root+'?view=help'} prefetch={false} className="s-inline">راهنمای نصب و تنظیمات سرور<ChevronLeft size={16}/></Link>
    </section>
    <section className="s-panel s-import-text">
      <div className="s-editor-bar"><Filename meta={{kind:'JS',path:name}}/>
        <CopyButton key={part??'whole'} styleName="s-primary" label={part===null?'کپی متن':'کپی این بخش'} value={current}/>
      </div>
      <div className="s-setup-hint"><Layers size={19}/><p>{images?'فقط ۷ عکس اصلی را می‌سازد. نشان SVG را مانند فایل‌های متنی کپی کنید.':'همهٔ فایل‌های سایت، از جمله تصویرها، در این متن هستند.'} اطلاعات به جایی ارسال نمی‌شود و فایل‌های متفاوت جایگزین نمی‌شوند.</p></div>
      <ManualArea key={part??'full'} className="s-import-raw" text={current} label={part===null?'متن کامل بازسازی':'متن بخش '+fa(part+1)}>
        <div className="s-segments s-script"><button type="button" aria-pressed={part===null} onClick={()=>setPart(null)}>متن کامل</button><button type="button" aria-pressed={part!==null} onClick={()=>setPart(0)}>کپی بخش‌به‌بخش</button></div>
      </ManualArea>
      <div className="s-import-footer">
        {part===null ? <><span>{sizeLabel(bytes)} · {fa(count)} فایل</span><a className="s-plain-url" href={`${root}/plain?view=${images?'images':'quick'}`}>متن خام</a><span>اگر متن بزرگ است، از کپی بخش‌به‌بخش استفاده کنید.</span></>:<>
          <p>هر بخش را به‌ترتیب و فقط یک بار به انتهای همان فایل اضافه کنید.</p>
          <div className="s-pager">
            <button type="button" disabled={part===0} onClick={()=>setPart(i=>i===null?0:i-1)} className="s-prev"><ChevronRight size={16}/>قبلی</button>
            <span>بخش {fa(part+1)} از {fa(pieces.length)}</span>
            <button type="button" disabled={part===pieces.length-1} className="s-next" onClick={()=>setPart(i=>i===null?0:i+1)}>بعدی<ChevronLeft size={16}/></button>
          </div>
        </>}
      </div>
    </section>
  </div>;
}
