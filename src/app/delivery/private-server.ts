import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {locationOf,type Artifacts,type FileId} from './files';
import {createPrivateKit, privateFilename, type FileBodies} from './kit';

// Neither the private document nor the temporary transfer ever accepts a path
// or payload from a browser. Read only the three allowlisted release artifacts.
export async function readVerifiedArtifact(catalog:Artifacts,signal:AbortSignal,id:FileId) {
  const data=await readFile(locationOf(id),{signal});
  if (data.byteLength!==catalog[id].bytes || createHash('sha256').update(data).digest('hex')!==catalog[id].sha256) throw Error('incomplete');
  return data;
}
export async function readVerifiedFiles(catalog:Artifacts,signal:AbortSignal):Promise<FileBodies> {
  const read=(id:FileId)=>readVerifiedArtifact(catalog,signal,id);
  const [host,source,guide]=await Promise.all([read('host'),read('source'),read('guide')]);
  return {host,source,guide};
}

let preparing=0;
export async function privateDownload(request:Request, catalog:Artifacts, privacy:Record<string,string>) {
  const headers={
    ...privacy,
    'Content-Type':'application/zip',
    'Content-Disposition':`attachment; filename="${privateFilename}"`,
    'Accept-Ranges':'none',
  };
  if(request.method==='HEAD') return new Response(null,{headers});
  if(preparing>=2) return Response.json({error:'در حال آماده‌سازی فایل‌ها هستیم. چند ثانیه بعد دوباره تلاش کنید.'},{status:503,headers:{...privacy,'Retry-After':'6'}});
  preparing++;
  try {
    const zip=await createPrivateKit(await readVerifiedFiles(catalog,request.signal));
    return new Response(new Uint8Array(zip),{headers});
  } catch {
    return Response.json({error:'امکان آماده‌سازی بسته نبود. فایل نصب در پوشهٔ downloads پروژه هم موجود است.'},{headers:privacy,status:503});
  } finally { preparing--; }
}
