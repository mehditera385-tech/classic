"use client";

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ChevronDown, ClipboardCopy, Download, EllipsisVertical, ExternalLink, FileArchive, FileText, FolderDown, FolderOpen, Info, KeyRound, RefreshCw, Share2 } from 'lucide-react';
import { Modal, Notice, Spinner } from '@/components/dialog';
import { persianDigits } from '@/lib/store';
import { prepareFile, releaseFile, type PreparedFile, type DownloadId } from './prepare';
import { privateFilename, receiptName } from './transfer';
import { OneTimeLink } from './locked/panel';
import type { Artifacts } from './files';

const labels = {ready:'بستهٔ کامل',host:'بستهٔ هاست',guide:'راهنمای نصب',source:'کد منبع سایت'};
const address = (name:string) => `/delivery/files/${name}`;
type FileProps = {kind:DownloadId; files:Artifacts; size:string};
type SaveWindow = Window & {showSaveFilePicker?: (options:{suggestedName:string})=>Promise<FileSystemFileHandle>};

function canShare(file: File) {
  try {return typeof navigator.share==='function' && typeof navigator.canShare==='function' && navigator.canShare({files:[file]});}
  catch {return false;}
}

function ProjectFiles({name}:{name:string}) {
  const file=name===privateFilename ? 'classic-door-host.zip' : name;
  return <details className="file-help">
    <summary><FolderOpen size={17}/>دریافت از فایل‌های پروژه<ChevronDown size={16}/></summary>
    <p>اگر محیط پروژه گزینهٔ «فایل‌ها» یا «خروجی پروژه» دارد، از آن قسمت وارد پوشهٔ <bdi>downloads</bdi> شوید و این فایل را بردارید:</p>
    <code dir="ltr">downloads/{file}</code>
    {name===privateFilename && <p>این نسخهٔ ساده برگهٔ خصوصی ندارد. پس از اولین اجرا، کلید مدیر در فایل <bdi dir="ltr">private/owner-key.txt</bdi> روی هاست ساخته می‌شود.</p>}
  </details>;
}

function PrivateInfo() {
  return <div className="private-info">
    <div><KeyRound size={17}/><span>کلید مدیر</span><bdi dir="ltr">{receiptName}</bdi></div>
    <div><FileArchive size={17}/><span>فایل هاست</span><bdi dir="ltr">classic-door-host.zip</bdi></div>
    <p>بسته را روی دستگاه خودتان باز کنید. فقط فایل هاست را بارگذاری کنید. هر بسته، کلید مخصوص خودش را دارد.</p>
  </div>;
}

// Optional last resort when the enclosing application disallows both links
// and popups. Copy a completely inert, self-contained HTML download page, only
// on explicit request, never code for a shell, developer tools, or another site.
function OfflineCopy({documentFile}:{documentFile:Blob}) {
  const [state,setState]=useState<'idle'|'loading'|'copied'|'manual'>('idle');
  const field=useRef<HTMLTextAreaElement>(null);
  async function copy(){
    setState('loading');
    try {
      if (typeof navigator.clipboard?.write==='function' && typeof ClipboardItem!=='undefined') {
        await navigator.clipboard.write([new ClipboardItem({'text/plain':documentFile.slice(0,documentFile.size,'text/plain')})]);
        setState('copied');
        return;
      }
    } catch { /* Fall through to an explicit local selection. */ }
    const el=field.current;
    if (!el) return;
    try {
      el.value=await documentFile.text();
      el.hidden=false;
      el.focus({preventScroll:true});
      el.select();
      if (document.execCommand('copy')) {
        el.hidden=true;
        el.value='';
        setState('copied');
      } else setState('manual');
    } catch {setState('manual');}
  }
  return <details className="file-help offline-copy">
    <summary><ClipboardCopy size={17}/>کپی برگهٔ آفلاین در رایانه<ChevronDown size={16}/></summary>
    <p>اگر دانلود و باز کردن تب بسته‌اند، در رایانهٔ شخصی متن این برگه را کپی کنید. برگه حاوی تمام فایل است؛ آن را برای کسی نفرستید.</p>
    <ol>
      <li>متن را در یک فایل خالی در برنامهٔ <bdi>Notepad</bdi> بچسبانید.</li>
      <li>با گزینهٔ <bdi>All Files</bdi> و نام <bdi dir="ltr">door.html</bdi> ذخیره کنید.</li>
      <li>آن فایل را با مرورگر باز کنید و «ذخیرهٔ فایل» را بزنید.</li>
    </ol>
    <button type="button" className="muted-btn" onClick={copy} disabled={state==='loading'}>{state==='loading' ? <Spinner/> : <ClipboardCopy size={17}/>}کپی برگه</button>
    <textarea ref={field} hidden dir="ltr" readOnly aria-label="متن برگهٔ آفلاین" wrap="off" onFocus={e=>e.currentTarget.select()} />
    <Notice success={state==='copied'?'برگه کپی شد. آن را در یک فایل متنی روی رایانه ذخیره کنید.':''} error={state==='manual'?'کپی خودکار ممکن نیست. متن را به‌صورت دستی کپی کنید یا از فایل‌های پروژه دریافت کنید.':''}/>
  </details>;
}

function SaveActions({data}:{data:PreparedFile}) {
  const [error,setError]=useState('');
  const [saved,setSaved]=useState(false);
  const [busy,setBusy]=useState(false);
  const [help,setHelp]=useState(false);
  const picker=window.self===window.top && typeof (window as SaveWindow).showSaveFilePicker==='function';
  const share=canShare(data.file);
  async function act(mode:'save'|'share') {
    setError('');setBusy(true);setSaved(false);
    try {
      if(mode==='share') await navigator.share({files:[data.file]});
      else {
        const handle=await (window as SaveWindow).showSaveFilePicker!({suggestedName:data.file.name});
        const writer=await handle.createWritable();
        try {await writer.write(data.file);await writer.close();}
        catch(e) {await writer.abort().catch(()=>undefined);throw e;}
        setSaved(true);
      }
    } catch(e) {
      if((e as Error)?.name !== 'AbortError') setError('این روش در مرورگر شما در دسترس نیست. یکی از گزینه‌های دیگر را انتخاب کنید.');
    } finally {setBusy(false);}
  }
  return <div className="transfer-options">
    <p>فایل آماده است. برای ذخیره، یکی از این روش‌ها را انتخاب کنید.</p>
    {picker && <button className="gold-btn" type="button" disabled={busy} onClick={()=>act('save')}><FolderDown size={18}/>انتخاب محل ذخیره</button>}
    {share && <button className={picker?'outline-btn':'gold-btn'} type="button" disabled={busy} onClick={()=>act('share')}><Share2 size={18}/>ذخیره یا اشتراک‌گذاری فایل</button>}
    <a className={picker||share?'outline-btn':'gold-btn'} href={data.pageUrl} target="_blank" rel="noopener noreferrer" onClick={()=>setHelp(true)}><ExternalLink size={18}/>باز کردن در تب جدید</a>
    <a className="outline-btn" href={data.localUrl} download={data.file.name} onClick={()=>setHelp(true)}><Download size={18}/>ذخیره در همین صفحه</a>
    <Notice error={error} success={saved ? 'فایل در پوشهٔ انتخابی ذخیره شد.' : ''}/>
    {help && <p className="transfer-hint" role="status"><Info size={17}/><span>در تب جدید «ذخیرهٔ فایل» را بزنید. اگر تب باز نشد، از روش‌های زیر استفاده کنید.</span></p>}
    <OfflineCopy documentFile={data.document}/>
  </div>;
}

function Prepare({kind,files,close,retry}:Omit<FileProps,'size'> & {close:()=>void;retry:()=>void}) {
  const [percent,setPercent]=useState(0);
  const [result,setResult]=useState<PreparedFile | null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const job=new AbortController();
    let prepared:PreparedFile | undefined;
    prepareFile(kind,files,job.signal,setPercent).then(data=>{
      if(job.signal.aborted) {releaseFile(data);return;}
      prepared=data;
      setResult(data);
    }).catch(()=>{
      if(!job.signal.aborted) {job.abort();setFailed(true);}
    });
    return ()=>{job.abort();if(prepared) releaseFile(prepared);};
  },[files,kind]);
  if(result) return <SaveActions data={result}/>;
  if(failed) {
    const name=kind==='ready'?privateFilename:files[kind].filename;
    return <div className="transfer-options">
      <Notice error="فایل آماده نشد. دوباره تلاش کنید یا فایل را از پوشهٔ پروژه بردارید."/>
      <button className="gold-btn" type="button" onClick={retry}><RefreshCw size={17}/>تلاش دوباره</button>
      <a href={address(name)} className="outline-btn" download={name}><Download size={17}/>دانلود مستقیم</a>
    </div>;
  }
  return <div className="transfer-options">
    <div className="transfer-progress-label" role="status"><Spinner/><span>{percent>=95?'بسته‌بندی و بررسی…':'آماده‌سازی فایل…'}</span><b>{persianDigits(percent)}٪</b></div>
    <div className="transfer-progress" role="progressbar" aria-label="آماده‌سازی فایل" aria-valuenow={percent}><i style={{width:percent+'%'}}/></div>
    <button className="outline-btn" type="button" onClick={close}>لغو</button>
  </div>;
}

export function DownloadFile({kind,files,size,children}:FileProps & {children:ReactNode}) {
  const [mode,setMode]=useState<'direct'|'local'|null>(null);
  const [attempt,setAttempt]=useState(0);
  const main=kind==='ready';
  const name=main?privateFilename:files[kind].filename;
  const label=labels[kind];
  const close=()=>setMode(null);
  const alternative=()=>setMode('local');
  // Never prevent the browser's native action or claim a download succeeded.
  // Open a visible fallback even when the embedding browser silently drops it.
  const direct=<a href={address(name)} download={name} className={main?"steps-link native-download":"file-link"} onClick={()=>setMode('direct')} aria-label={main?"دانلود مستقیم بستهٔ کامل":`دانلود ${label}`}>
    {children}<Download className="file-icon" size={main?18:20} aria-hidden="true"/>
  </a>;
  return <div className={main?'file-control primary-package':'file-control'}>
    {main ? <>
      <div className="release-actions">
        <OneTimeLink/>
        {direct}
      </div>
      <div className="package-meta"><FileArchive size={16} aria-hidden="true"/><span>فایل نصب، کلید مدیر، سورس و راهنما</span><i/>{size}</div>
    </> : <div className="file-row">
      {direct}
      <button type="button" className="icon-btn more-download" title="روش جایگزین" aria-label={`روش دیگر دریافت ${label}`} aria-haspopup="dialog" onClick={alternative}><EllipsisVertical size={20}/></button>
    </div>}
    {mode && <Modal title={`دریافت ${label}`} close={close} className="transfer-modal">
      <div className="transfer-file"><span className="extra-icon">{kind==='guide'?<FileText size={23}/>:<FileArchive size={23}/>}</span>
        <div><bdi dir="ltr">{name}</bdi><small>{size}</small></div>
      </div>
      {mode==='direct'? <div className="transfer-options">
        <p role="status">پوشهٔ دانلودهای دستگاه را بررسی کنید. اگر دریافت شروع نشد، از روش جایگزین استفاده کنید.</p>
        <button type="button" className="gold-btn" onClick={alternative}><FolderDown size={19}/>روش جایگزین ذخیره</button>
        {main && <PrivateInfo/>}
      </div> : <Prepare key={attempt} kind={kind} files={files} close={close} retry={()=>setAttempt(i=>i+1)}/>}
      <ProjectFiles name={name}/>
    </Modal>}
  </div>;
}

export function InstallLink() {
  return <a className="install-jump" href="#install">مراحل نصب<ArrowDown size={16}/></a>;
}
