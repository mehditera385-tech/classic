import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import type { Artifact, Artifacts, FileId } from './files';
import { partBytes, privateFilename, transferType } from './transfer';

export type DownloadId = FileId | 'ready';
export type PreparedFile = {file:File; localUrl:string; pageUrl:string; document:Blob};

// The optional local page is a self-contained document containing one plain
// download link. No scripts, platform URLs, database settings or requests.
function savePage(file:File, dataUrl:string) {
  if(!/^[a-z0-9.-]+$/i.test(file.name) || !dataUrl.startsWith(`data:${file.type};base64,`)) throw new Error('format');
  const before=`<!doctype html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';form-action 'none';base-uri 'none'"><title>ذخیرهٔ فایل | کلاسیک درب</title><style>
*{box-sizing:border-box}body{color:#f8efe1;margin:0;display:grid;min-height:100vh;min-height:100svh;place-items:center;background:radial-gradient(ellipse at 50% 15%,#322315,#100d0a 75%);font-family:Tahoma,Arial,sans-serif;padding:18px;line-height:2}main{text-align:center;max-width:430px;width:100%;min-width:0;border:1px solid #57412a;background:#18130fd9;padding:30px clamp(17px,6vw,40px);border-radius:20px}svg{color:#f3c364}h1{margin:5px 0;font-size:24px}bdi{display:block;color:#decdb9;overflow-wrap:anywhere;font:16px/2 Arial,sans-serif}a{margin:22px 0 0;background:linear-gradient(#ffdc82,#efb644);color:#221608;font-weight:bold;font-size:17px;text-decoration:none;border-radius:12px;padding:8px 16px;display:flex;gap:9px;align-items:center;justify-content:center}a svg{color:inherit}p{color:#c8bcae;font-size:14px;margin:18px 0 0}strong{color:#fbd582;display:block;margin-bottom:12px}</style></head>
<body><main><strong>کلاسیک درب</strong><svg aria-hidden="true" width="55" height="55" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M12 2 3 6v6q0 6 9 10 9-4 9-10V6L12 2Z"/><path d="m8 12 3 3 5-6"/></svg><h1>فایل آمادهٔ ذخیره است</h1><bdi dir="ltr">${file.name}</bdi><a download="${file.name}" href="`;
  const after=`"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/></svg>ذخیرهٔ فایل</a><p>${file.name===privateFilename?'این بسته خصوصی است. آن را روی دستگاه خودتان باز کنید و فقط فایل <bdi>classic-door-host.zip</bdi> را روی هاست بگذارید. برگهٔ <bdi>ADMIN-KEY.txt</bdi> را برای خودتان نگه دارید.':'برای ذخیره، دکمه را بزنید و پوشهٔ دانلودها را بررسی کنید.'}</p></main></body></html>`;
  return new Blob([before,dataUrl,after],{type:'text/html;charset=utf-8'});
}

async function readChunk(kind:FileId, index:number, signal:AbortSignal) {
  for(let attempt=0;attempt<3;attempt++) {
    if (signal.aborted) throw new Error('cancelled');
    const controller=new AbortController();
    const cancel=()=>controller.abort();
    signal.addEventListener('abort',cancel,{once:true});
    const timer=window.setTimeout(cancel,18000);
    try {
      const response=await fetch(`/delivery/files/${kind}?chunk=${index}`,{
        cache:'no-store', credentials:'same-origin', signal:controller.signal,
        headers:{Accept:'application/json'},
      });
      if(!response.ok) throw Error('read');
      return await response.json() as {content:string;hash:string;start:number};
    } catch(error) {
      if(signal.aborted || attempt===2) throw error;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
    }
    await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
  }
  throw Error('read');
}

async function load(kind:FileId,item:Artifact,signal:AbortSignal,increment:(size:number)=>void) {
  const bytes=new Uint8Array(item.bytes);
  const count=Math.ceil(item.bytes/partBytes);
  let next=0;
  async function worker() {
    while(next<count) {
      const index=next++;
      const start=index*partBytes;
      const {content,hash,start:offset}=await readChunk(kind,index,signal);
      if(signal.aborted) throw Error('cancelled');
      const expected=Math.min(item.bytes-start,partBytes);
      if(hash!==item.sha256 || offset!==start || typeof content!=='string' || content.length!==Math.ceil(expected/3)*4) throw Error('incomplete');
      const raw=atob(content);
      if(raw.length!==expected) throw Error('incomplete');
      for(let i=0;i<raw.length;i++) bytes[start+i]=raw.charCodeAt(i);
      increment(raw.length);
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  if (bytesToHex(sha256(bytes))!==item.sha256) throw Error('incomplete');
  if (signal.aborted) throw new Error('cancelled');
  return bytes;
}

function asDataUrl(file:File) {
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(new Error('read'));
    reader.readAsDataURL(file);
  });
}

export async function prepareFile(id:DownloadId, catalog:Artifacts, signal:AbortSignal, progress:(p:number)=>void) {
  const total=id==='ready'?catalog.host.bytes+catalog.source.bytes+catalog.guide.bytes:catalog[id].bytes;
  let received=0;
  const increment=(size:number)=>{received+=size;progress(Math.floor((received*95)/total));};
  const read=(key:FileId)=>load(key,catalog[key],signal,increment);
  let file:File;
  if(id==='ready') {
    const {createPrivateKit}=await import('./kit');
    const data=await createPrivateKit({host:await read('host'),source:await read('source'),guide:await read('guide')});
    file=new File([new Uint8Array(data)],privateFilename,{type:'application/zip'});
  } else {
    const name=catalog[id].filename;
    file=new File([await read(id)],name,{type:transferType(name)});
  }
  if(received!==total || signal.aborted) throw Error('incomplete');
  progress(99);
  const document=savePage(file,await asDataUrl(file));
  if(signal.aborted) throw Error('cancelled');
  return {file,localUrl:URL.createObjectURL(file),pageUrl:URL.createObjectURL(document),document};
}
export function releaseFile(data:PreparedFile) {
  URL.revokeObjectURL(data.localUrl);
  URL.revokeObjectURL(data.pageUrl);
}
