"use client";

import Link from 'next/link';
import { CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown, CircleCheck, FileSearch, Folder, FolderOpen, FolderTree, RotateCcw, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Confirm } from '@/components/dialog';
import { digits } from '@/lib/store';
import { address, folders, type Entry, fa } from './manifest';
import { FileGlyph } from './controls';

type Props = {
  list:Entry[];
  current:Entry;
  copied:number[];
  reset:()=>void;
};
function normalize(text:string) {
  return digits(text).toLowerCase().replaceAll('ي','ی').replaceAll('ك','ک').replace(/[\u200c\s\u064b-\u065f]/g,'');
}
export function Directory({list, current, copied, reset}:Props) {
  const [query, setQuery]=useState('');
  const [notCopied, setNotCopied]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const search=useRef<HTMLInputElement>(null);
  const tree=useRef<HTMLDivElement>(null);
  const mobile=useRef<HTMLInputElement>(null);
  const q=normalize(query);
  const matches=list.filter(entry=>!notCopied||!copied.includes(entry.id)).filter(entry=>!q || normalize(`${entry.path} ${entry.kind} ${folders[entry.folder].name} ${entry.title} ${entry.id}`).includes(q));
  const filtered=!!q||notCopied;
  useEffect(()=>{
    function hotkey(e:KeyboardEvent) {
      if(e.key!=='/' || e.altKey || e.metaKey || e.ctrlKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if(mobile.current) mobile.current.checked=true;
      search.current?.focus();
    }
    window.addEventListener('keydown',hotkey);
    return ()=>window.removeEventListener('keydown',hotkey);
  },[]);
  useEffect(()=>{
    if(mobile.current) mobile.current.checked=false;
    const box=tree.current;
    const active=box?.querySelector<HTMLElement>('[aria-current="page"]');
    if(!box || !active) return;
    const folder=active.closest('details');
    if(folder) folder.open=true;
    const rect=active.getBoundingClientRect(), outer=box.getBoundingClientRect();
    if(rect.bottom > outer.bottom || rect.top<outer.top) box.scrollTop+=rect.top-outer.top-65;
  },[current.id]);
  function toggleAll(){
    const open=!expanded;
    tree.current?.querySelectorAll('details').forEach(group=>{group.open=open;});
    setExpanded(open);
  }
  function clear() {setQuery('');setNotCopied(false);search.current?.focus();}
  return <aside className="s-directory s-panel" aria-label="فهرست فایل‌های پروژه">
    <input ref={mobile} id="s-sidebar" type="checkbox" className="s-mobile-check"/>
    <label className="s-mobile-label" htmlFor="s-sidebar">
      <FolderTree size={18}/>فهرست فایل‌ها <span>{fa(current.id)} از {fa(list.length)}</span><ChevronDown size={18}/>
    </label>
    <div className="s-foldable">
      <div className="s-dir-head">
        <div className="s-dir-title">
          <FolderTree size={19} aria-hidden="true"/><h2>فهرست فایل‌ها</h2>
          <button type="button" className="s-square s-script" aria-label={expanded?'بستن همهٔ پوشه‌ها':'باز کردن همهٔ پوشه‌ها'} title={expanded?'بستن همهٔ پوشه‌ها':'باز کردن همهٔ پوشه‌ها'} onClick={toggleAll}>{expanded?<ChevronsDownUp size={17}/>:<ChevronsUpDown size={17}/>}</button>
        </div>
        <div className="s-lookup s-script">
          <Search size={17}/>
          <input value={query} ref={search} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')clear();}} placeholder="جستجوی فایل…" aria-label="جستجوی فایل" dir={query?'auto':'rtl'} autoComplete="off" autoCapitalize="off" spellCheck={false}/>
          {query ? <button type="button" aria-label="پاک کردن جستجو" className="s-square" onClick={()=>{setQuery('');search.current?.focus();}}><X size={15}/></button> : <kbd>/</kbd>}
        </div>
        {filtered && <div className="s-filter-note"><span role="status">{fa(matches.length)} {notCopied?'فایل باقی‌مانده':'نتیجه'}</span><button type="button" onClick={clear}>نمایش همه</button></div>}
      </div>
      <nav className="s-tree" ref={tree} aria-label="مرور کد پروژه">
        {folders.map((folder,index)=>{
          const entries=matches.filter(item=>item.folder===index);
          if(!entries.length)return null;
          return <details key={`${index}-${filtered}`} className="s-folder" open={filtered||expanded||current.folder===index}>
            <summary><ChevronDown className="s-folder-arrow" size={15}/><Folder size={18} className="s-closed"/><FolderOpen size={18} className="s-open"/><b>{folder.name}</b><small>{fa(entries.length)}</small></summary>
            <div className="s-leaves">
              {entries.map(file=><Link href={address(file.id)} scroll={false} prefetch={false} key={file.path} className="s-leaf" dir="ltr"
                title={file.path} aria-label={`${file.title}، ${file.path}`} aria-current={current.id===file.id?'page':undefined}
                onClick={()=>{if(mobile.current)mobile.current.checked=false;}}>
                <FileGlyph kind={file.kind}/><bdi dir="ltr">{file.name}</bdi>
                {copied.includes(file.id)?<CheckCheck className="s-tree-check" size={16} aria-label="کپی شده"/>:file.folder===0?<span className="s-leaf-caption" dir="rtl">{file.title}</span>:null}
              </Link>)}
            </div>
          </details>;
        })}
        {!matches.length&&<div className="s-no-match"><FileSearch size={30}/><p>{query?'فایلی پیدا نشد.':'همهٔ فایل‌ها کپی شدند.'}</p><button className="s-inline" type="button" onClick={clear}>نمایش همهٔ فایل‌ها</button></div>}
      </nav>
      <div className="s-progress s-script">
        <div className="s-status-line">
          <button type="button" className="s-track" aria-pressed={notCopied} aria-label="نمایش فقط فایل‌های باقی‌مانده" title="نمایش فقط فایل‌های باقی‌مانده" onClick={()=>setNotCopied(v=>!v)}>
            <CircleCheck size={16}/><span>{fa(copied.length)} از {fa(list.length)} فایل کپی شده</span>
          </button>
          {!!copied.length&&<button className="s-square s-reset" type="button" aria-label="بازنشانی پیشرفت" onClick={()=>setConfirm(true)} title="بازنشانی پیشرفت"><RotateCcw size={14}/></button>}
          <span className="s-progress-number">{fa(Math.round(100*copied.length/list.length))}٪</span>
        </div>
        <progress aria-label="پیشرفت کپی" value={copied.length} max={list.length}/>
      </div>
    </div>
    {confirm&&<Confirm title="بازنشانی پیشرفت" detail="فقط علامت‌های کپی در این مرورگر پاک می‌شوند. فایل‌ها و مخزن گیت‌هاب تغییر نمی‌کنند." label="بازنشانی" close={()=>setConfirm(false)} confirm={()=>{reset();setNotCopied(false);setConfirm(false);}}/>}
  </aside>;
}
