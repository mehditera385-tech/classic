"use client";

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, GitBranch, Image as Picture, PenTool, TextSelect } from 'lucide-react';
import { Modal } from '@/components/dialog';
import { fa, type Entry } from './manifest';

export function FileGlyph({kind}:{kind:string}) {
  if(kind==='TSX') return <svg aria-hidden="true" className="s-react-symbol" viewBox="-12 -11 24 22" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.15">
    <circle cx="0" cy="0" r="1.85" fill="currentColor" stroke="none"/>
    {[0,60,120].map(deg=><ellipse key={deg} rx="11" ry="4.2" transform={`rotate(${deg})`}/>)}
  </svg>;
  if(kind==='Git') return <GitBranch aria-hidden="true" size={16} color="#ed966f"/>;
  if(kind==='SVG') return <PenTool aria-hidden="true" size={16} color="#f3b172"/>;
  if(kind==='JPG'||kind==='WEBP') return <Picture aria-hidden="true" size={17} color="#91cea5"/>;
  const glyphs:Record<string,string>={TS:'TS',JS:'JS',CSS:'#',JSON:'{ }',SQL:'DB',MD:'M↓',HTML:'<>',SH:'>_',Config:'≡',ENV:'=',YAML:'Y'};
  return <span className={`s-glyph s-glyph-${kind.toLowerCase()}`} aria-hidden="true" dir="ltr">{glyphs[kind] || '‹›'}</span>;
}

export function CopyButton({value,label,iconOnly=false,styleName='',onCopied,description}: {
  value:string|(()=>string);label:string;iconOnly?:boolean;styleName?:string;onCopied?:()=>void;description?:string;
}) {
  const [done,setDone]=useState(false);
  const [fallback,setFallback]=useState<string|null>(null);
  const [working,setWorking]=useState(false);
  const manual=useRef<HTMLTextAreaElement>(null);
  const timer=useRef<number>(undefined);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  useEffect(()=>{
    if(fallback===null) return;
    const tick=window.requestAnimationFrame(()=>{
      manual.current?.focus({preventScroll:true});
      manual.current?.select();
    });
    return ()=>window.cancelAnimationFrame(tick);
  },[fallback]);
  function success() {
    clearTimeout(timer.current);
    setDone(true);
    onCopied?.();
    timer.current=window.setTimeout(()=>setDone(false),2200);
  }
  async function copy() {
    if(working) return;
    setWorking(true);
    const text=typeof value==='function'?value():value;
    let copied=false;
    try {
      if (window.isSecureContext && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied=true;
      }
    } catch { /* Clipboard permission is often restricted in embeds. */ }
    if (!copied) {
      const selection=document.createElement('textarea');
      selection.className='s-clipboard-buffer';
      selection.spellcheck=false;
      selection.dir='ltr';
      selection.value=text;
      selection.readOnly=true;
      const previous=document.activeElement;
      document.body.appendChild(selection);
      try {
        selection.focus({preventScroll:true});
        selection.select();
        selection.setSelectionRange(0,text.length);
        if(selection.selectionEnd===text.length) copied=document.execCommand('copy');
      } catch { /* The full manual text stays available below. */ }
      finally {selection.remove();if(previous instanceof HTMLElement) previous.focus({preventScroll:true});}
    }
    setWorking(false);
    if(copied) success(); else setFallback(text);
  }
  return <>
    <button type="button" className={`s-copy s-script ${styleName} ${iconOnly?'s-square':''}`} data-done={done} onClick={copy} aria-label={label} title={description || label} disabled={working}>
      {done?<Check size={16}/>:<Copy size={16}/>}
      {!iconOnly && <span>{done?'کپی شد':working?'در حال کپی…':label}</span>}
      {iconOnly && done && <small className="s-feedback" role="status">کپی شد</small>}
    </button>
    {fallback!==null&&<Modal title="کپی دستی" className="s-manual-dialog" close={()=>setFallback(null)}>
      <p>مرورگر اجازهٔ کپی خودکار نداد. متن زیر را کپی کنید. روی رایانه از <bdi>Ctrl + C</bdi> و روی گوشی از گزینهٔ «کپی» استفاده کنید.</p>
      <textarea dir="ltr" className="s-raw-area" ref={manual} value={fallback} aria-label="متن کامل برای کپی دستی" rows={fallback.length<120?2:9} readOnly autoCapitalize="off" spellCheck={false} wrap="off" onFocus={e=>e.target.select()} onCopy={e=>{
        if(e.currentTarget.selectionStart===0 && e.currentTarget.selectionEnd===fallback.length) success();
      }}/>
      <div className="s-manual-actions"><button type="button" className="s-soft" onClick={()=>{manual.current?.focus();manual.current?.select();}}><TextSelect size={17}/>انتخاب همه</button>
        <button type="button" className="s-primary" onClick={()=>setFallback(null)}>{done?'کپی شد، بستن':'بستن'}</button></div>
    </Modal>}
  </>;
}

export function Filename({meta}:{meta:Pick<Entry,'kind'|'path'>}) {
  const slash=meta.path.lastIndexOf('/')+1;
  return <div className="s-file-identity" dir="ltr">
    <FileGlyph kind={meta.kind}/>
    <bdi className="s-file-path" dir="ltr"><span>{meta.path.slice(0,slash)}</span><b>{meta.path.slice(slash)}</b></bdi>
    <CopyButton label="کپی مسیر" value={meta.path} description={`کپی مسیر ${meta.path}`} styleName="s-path-action"/>
  </div>;
}
export function NumberOf({current,max}:{current:number;max:number}) {
  return <span className="s-numberof">فایل <b>{fa(current)}</b> از <b>{fa(max)}</b></span>;
}
export function ManualArea({text,label,className='',onCopied,children}: {text:string;label:string;className?:string;onCopied?:()=>void;children?:ReactNode}) {
  const input=useRef<HTMLTextAreaElement>(null);
  return <div className={`s-raw-box ${className}`}>
    <div className="s-raw-bar">{children}<button type="button" className="s-small-action s-script" onClick={()=>{input.current?.focus();input.current?.select();}}><TextSelect size={16}/>انتخاب همه</button></div>
    <textarea spellCheck={false} readOnly wrap="off" dir="ltr" aria-label={label} rows={13} autoCorrect="off" autoCapitalize="off" className="s-raw-area" ref={input} value={text}
      onCopy={e=>{if(e.currentTarget.selectionStart===0&&e.currentTarget.selectionEnd===text.length)onCopied?.();}}/>
  </div>;
}
