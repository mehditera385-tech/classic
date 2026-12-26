"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, CodeXml, Maximize2, Minimize2, TextSelect, WrapText } from 'lucide-react';
import { address, fa, root, sizeLabel, type Entry } from './manifest';
import { CopyButton, Filename, ManualArea, NumberOf } from './controls';
import { Directory } from './directory';

import { useCopied } from './progress';

export function SourceReader({list,revision,selected,body,html}: {list:Entry[];revision:string;selected:number;body:string;html:string|null}) {
  const meta=list[selected-1];
  const [plain,setPlain]=useState(false);
  const [wrap,setWrap]=useState(true);
  const [wide,setWide]=useState(false);
  const viewer=useRef<HTMLDivElement>(null);
  const copied=useCopied(revision);
  const completed=copied.current.includes(meta.id);
  const mark=()=>copied.mark(meta.id,true);
  const lines=Array.from({length:meta.lines},(_,i)=>i+1).join('\n');
  useEffect(()=>{
    if(!wide) return;
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!document.querySelector('dialog[open]'))setWide(false);};
    document.addEventListener('keydown',key);
    return ()=>document.removeEventListener('keydown',key);
  },[wide]);
  useEffect(()=>{
    const box=viewer.current;
    if(!box)return;
    box.scrollTop=0;box.scrollLeft=0;
  },[meta.id,wrap,plain]);
  return <div className={`s-workbench${wide?' s-expanded':''}`}>
    <Directory list={list} current={meta} copied={copied.current} reset={copied.reset}/>
    <section className="s-editor s-panel" aria-label={meta.title}>
      <header className="s-editor-bar" key={meta.id}>
        <Filename meta={meta}/>
        <div className="s-tools">
          <div className="s-view-buttons s-script">
            <button type="button" className="s-square" onClick={()=>setPlain(v=>!v)} aria-pressed={plain} title={plain?'نمایش رنگی':'متن ساده برای انتخاب دستی'} aria-label={plain?'نمایش رنگی':'متن ساده'}>{plain?<CodeXml size={18}/>:<TextSelect size={18}/>}</button>
            <button type="button" className="s-square" onClick={()=>setWrap(v=>!v)} disabled={plain} aria-pressed={wrap} title="شکستن خطوط طولانی" aria-label="شکستن خطوط طولانی"><WrapText size={18}/></button>
            <button type="button" className="s-square" onClick={()=>setWide(v=>!v)} title={wide?'خروج از نمای بزرگ':'بزرگ‌نمایی'} aria-label={wide?'خروج از نمای بزرگ':'بزرگ‌نمایی'}>{wide?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button>
          </div>
          <CopyButton styleName="s-primary" label={meta.image?'کپی Base64':'کپی کد'} value={body} onCopied={mark}/>
        </div>
      </header>
      {meta.image&&<div className="s-photo-note">
        <Image unoptimized src={meta.path.slice('public'.length)} alt={meta.title} width={76} height={64}/>
        <p>این عکس به‌صورت متن <bdi>Base64</bdi> است. برای ساختن فایل واقعی عکس، از «بازسازی تصاویر» استفاده کنید.</p>
        <Link prefetch={false} href={`${root}?view=images&file=${meta.id}`}>بازسازی تصاویر<ChevronLeft size={15}/></Link>
      </div>}
      {plain?<ManualArea key={'manual'+meta.id} text={body} label="متن کامل فایل" onCopied={mark}>متن ساده</ManualArea>:<div key={'highlight'+meta.id} className={`s-code-scroll${wrap?' s-wrapped':''}${html?' s-tagged':''}`} dir="ltr" ref={viewer} tabIndex={0} aria-label={`محتوای ${meta.path}`}>
        <pre aria-hidden="true" className="s-gutter">{lines}</pre>
        <pre className="s-code-body" onCopy={event=>{
          const selected=window.getSelection()?.toString();
          if(selected===body || (body.endsWith('\n') && selected===body.slice(0,-1))) {
            event.clipboardData.setData('text/plain',body);
            event.preventDefault();
            mark();
          }
        }}>
          {html?<code dangerouslySetInnerHTML={{__html:html}}/>:<code>{body}</code>}
        </pre>
      </div>}
      <div className="s-editor-status">
        <div className="s-statistics" dir="ltr"><span className="s-language">{meta.kind}</span><i/><bdi dir="rtl">{fa(meta.lines)} خط</bdi><i/><bdi dir="rtl">{sizeLabel(meta.bytes)}</bdi></div>
        <button type="button" aria-pressed={completed} className="s-mark s-script" onClick={()=>copied.mark(meta.id,!completed)}><span>{completed && <Check size={12} strokeWidth={3}/>}</span>کپی کردم</button>
      </div>
      <nav className="s-pager" aria-label="مرور به ترتیب فایل">
        {meta.id===1?<button disabled className="s-prev" type="button"><ChevronRight size={17}/>فایل قبلی</button>:<Link href={address(meta.id-1)} className="s-prev" prefetch={false} scroll={false}><ChevronRight size={17}/>فایل قبلی</Link>}
        <NumberOf current={meta.id} max={list.length}/>
        {meta.id===list.length?<button disabled type="button" className="s-next">فایل بعدی<ChevronLeft size={17}/></button>:<Link href={address(meta.id+1)} className="s-next" prefetch={false} scroll={false}>فایل بعدی<ChevronLeft size={17}/></Link>}
      </nav>
    </section>
  </div>;
}
