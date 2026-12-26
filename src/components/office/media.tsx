"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Check, CloudUpload, ImagePlus, PencilLine, RotateCcw, Trash2, X } from "lucide-react";
import { errorText, request } from "@/lib/client";
import { defaults, fileLimit, formatDate, imageHint, initialModels, persianDigits, type MediaFile } from "@/lib/store";
import { Confirm, Modal, Notice, Spinner } from "../dialog";
import { Field } from "../fields";
import { AdminSearch, matches, Status, useList } from "./common";

const presets = [
  {src:defaults.hero, code:"ورودی اصلی"}, {src:defaults.background, code:"ویترین"},
  {src:defaults.logo, code:"نشان سایت"}, {src:"/images/entrance.jpg", code:"عکس ورودی"},
  ...initialModels.map(p => ({src:p.image, code:p.name})),
];
const source = (id:string) => `/api/media/${id}`;
function Uploader({done}: {done:(photo:MediaFile)=>void}) {
  const input = useRef<HTMLInputElement>(null);
  const [selection,setSelection] = useState<{url:string; file:File}|null>(null);
  const [code,setCode] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  useEffect(() => () => {if (selection) URL.revokeObjectURL(selection.url);}, [selection]);
  function picked(e:ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value="";
    if (!file) return;
    if (!file.size || file.size > fileLimit || !["image/jpeg","image/png","image/webp"].includes(file.type)) return setError(imageHint);
    setError("");
    setSelection({file, url:URL.createObjectURL(file)});
    setCode(file.name.replace(/\.[^.]+$/, "").slice(0,60) || `تصویر ${persianDigits(Date.now())}`);
  }
  async function upload() {
    if (!selection || busy) return;
    if (!code.trim()) return setError("برای فایل یک کد یا نام یکتا بنویسید.");
    const form = new FormData(); form.set("photo", selection.file); form.set("code",code);
    setBusy(true); setError("");
    try {
      const saved = await request<MediaFile>("/api/manage",form);
      setSelection(null); done(saved);
    } catch(e) {setError(errorText(e));}
    finally {setBusy(false);}
  }
  return <div className="uploader">
    <input aria-label="انتخاب فایل تصویر" hidden type="file" accept="image/jpeg,image/png,image/webp" ref={input} onChange={picked}/>
    {selection ? <div className="selected-media">
      <img src={selection.url} alt="پیش‌نمایش فایل"/>
      <Field label="کد فایل" dir="auto" name="code" value={code} maxLength={80} onChange={e => setCode(e.target.value)}/>
      <button type="button" className="gold-btn" disabled={busy} onClick={upload}>{busy ? <Spinner/> : <CloudUpload size={19}/>}بارگذاری عکس</button>
      <button type="button" className="icon-btn" aria-label="لغو بارگذاری" onClick={() => {setSelection(null); setError("");}} disabled={busy}><X size={17}/></button>
    </div> : <button type="button" className="upload-box" onClick={() => input.current?.click()}><ImagePlus size={24}/><span>بارگذاری تصویر جدید</span><small>حداکثر ۵ مگابایت • JPG، PNG یا WebP</small></button>}
    <Notice error={error}/>
  </div>;
}
function Picker({current, choose, close}: {current:string; choose:(src:string)=>void; close:()=>void}) {
  const {data,loading,error} = useList<MediaFile>("media");
  const options = [...data.map(file => ({src:source(file.id),code:file.code})),...presets];
  const [q,setQ] = useState("");
  return <Modal title="انتخاب تصویر" close={close} className="media-picker">
    <Uploader done={file => choose(source(file.id))}/>
    <div className="line-between list-head"><h3>تصاویر کتابخانه</h3><AdminSearch value={q} change={setQ} label="جست‌وجوی کد فایل"/></div>
    <Status loading={loading} error={error}/>
    <div className="picker-grid">{options.filter(item => matches(q,item.code)).map(option => <button type="button" key={option.src} aria-pressed={option.src === current} onClick={() => choose(option.src)}>
      {option.src === current && <Check size={18}/>}
      <img loading="lazy" src={option.src} alt=""/><span>{option.code}</span>
    </button>)}</div>
  </Modal>;
}
export function ImageField({value,label,change,original}: {value:string; label:string; change:(src:string)=>void; original?:string}) {
  const [open,setOpen] = useState(false);
  return <div className="picture-field">
    <b>{label}</b>
    <button type="button" className="picture-current" aria-label={`انتخاب ${label}`} onClick={() => setOpen(true)}>{value ? <img src={value} alt={label}/> : <ImagePlus size={42}/>}</button>
    <div className="line-between">
      <button type="button" className="text-link" onClick={() => setOpen(true)}><ImagePlus size={17}/>{value ? "تغییر تصویر" : "انتخاب تصویر"}</button>
      {original && value !== original && <button type="button" className="icon-btn" aria-label="بازگردانی تصویر اولیه" title="بازگردانی تصویر اولیه" onClick={() => change(original)}><RotateCcw size={17}/></button>}
    </div>
    {open && <Picker current={value} close={() => setOpen(false)} choose={src => {change(src); setOpen(false);}}/>}
  </div>;
}
export function MediaLibrary() {
  const {data,loading,error,setError,refresh} = useList<MediaFile>("media");
  const [edit,setEdit] = useState<MediaFile|null>(null);
  const [remove,setRemove] = useState<MediaFile|null>(null);
  const [busy,setBusy] = useState(false);
  const [issue,setIssue] = useState("");
  const [q,setQ] = useState("");
  async function apply() {
    setBusy(true); setIssue(""); setError("");
    try {
      if (edit) await request("/api/manage", {action:"rename-media",id:edit.id,code:edit.code});
      if (remove) await request("/api/manage", {action:"delete-media",id:remove.id});
      setEdit(null); await refresh();
    } catch(e) {if (edit) setIssue(errorText(e)); else setError(errorText(e));}
    finally {setRemove(null); setBusy(false);}
  }
  const visible = data.filter(file => matches(q, file.code));
  return <div className="office-section panel">
    <h2>تصاویر بارگذاری‌شده</h2>
    <p>فقط تصاویر عمومی سایت را اینجا بارگذاری کنید. عکس‌های خصوصی گفت‌وگوها جدا نگهداری می‌شوند.</p>
    <Uploader done={refresh}/>
    <div className="line-between list-head"><b>{persianDigits(visible.length)} فایل</b><AdminSearch value={q} change={setQ} label="جست‌وجوی کد فایل"/></div>
    <Status loading={loading} error={error} empty={!visible.length ? "تصویری برای نمایش وجود ندارد." : ""}/>
    <div className="media-grid">{visible.map(file => <article key={file.id}>
      <a href={source(file.id)} target="_blank" rel="noopener noreferrer"><img src={source(file.id)} alt={file.code} loading="lazy"/></a>
      <div><b>{file.code}</b><small>{formatDate(file.createdAt,false)}</small></div>
      <div className="line-between"><button type="button" className="text-link" onClick={() => {setIssue(""); setEdit(file);}}><PencilLine size={15}/>ویرایش کد فایل</button><button type="button" aria-label="حذف تصویر" className="icon-btn remove-btn" onClick={() => setRemove(file)}><Trash2 size={17}/></button></div>
    </article>)}</div>
    {edit && <Modal title="ویرایش کد فایل" close={() => setEdit(null)}>
      <div className="form-grid"><Field label="کد فایل" value={edit.code} maxLength={80} onChange={e => setEdit({...edit, code:e.target.value})}/><Notice error={issue}/><button className="gold-btn" onClick={apply} disabled={busy}>{busy && <Spinner/>}ذخیره کد فایل</button></div>
    </Modal>}
    {remove && <Confirm title="حذف تصویر" detail={`فایل «${remove.code}» حذف شود؟`} confirm={apply} close={() => setRemove(null)} busy={busy}/>}
  </div>;
}
