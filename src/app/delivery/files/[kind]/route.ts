import { createReadStream } from 'node:fs';
import { open } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { artifacts, locationOf, releaseNames, type FileId } from '../../files';
import { partBytes, transferType, privateFilename } from '../../transfer';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const privacy = {
  'X-Content-Type-Options':'nosniff',
  'Cache-Control':'private, no-store, no-transform',
  'X-Robots-Tag':'noindex, nofollow, noarchive',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer',
};

type RouteArgs = {params:Promise<{kind:string}>};
const ids = Object.keys(releaseNames) as FileId[];

// A deliberately small JSON representation for the optional in-browser save
// flow. It does not rely on a proxy forwarding Range or Content-Range headers.
async function part(id:FileId, index:string, size:number, hash:string, head:boolean) {
  const start=Number(index)*partBytes;
  if (!/^(?:0|[1-9]\d{0,5})$/.test(index) || start>=size) {
    return Response.json({error:'بخش درخواستی وجود ندارد.'},{status:400,headers:privacy});
  }
  if (head) return new Response(null,{headers:{...privacy,'Content-Type':'application/json'}});
  const file=await open(locationOf(id),'r');
  try {
    const buffer=Buffer.alloc(Math.min(partBytes,size-start));
    let offset=0;
    while (offset<buffer.length) {
      const read=await file.read(buffer,offset,buffer.length-offset,start+offset);
      if (!read.bytesRead) return Response.json({error:'فایل ناقص است.'},{status:503,headers:privacy});
      offset+=read.bytesRead;
    }
    return Response.json({start,hash,content:buffer.toString('base64')},{headers:privacy});
  } finally { await file.close(); }
}

export async function GET(request:Request, {params}:RouteArgs) {
  const {kind} = await params;
  // Resolve only known keys and filenames. Keep old links valid, too.
  const id=ids.find(key=>kind===key || kind===releaseNames[key]);
  const catalog = await artifacts();
  if (catalog && kind===privateFilename) {
    const {privateDownload}=await import('../../private-server');
    return privateDownload(request,catalog,privacy);
  }
  if (!catalog || !id) return new Response('فایلی یافت نشد.', {status:404,headers:privacy});
  const item = catalog[id];
  const head=request.method==='HEAD';
  const index=new URL(request.url).searchParams.get('chunk');
  if (index!==null) return part(id,index,item.bytes,item.sha256,head);

  const headers = new Headers({
    ...privacy,
    'Accept-Ranges':'bytes',
    'Content-Type': transferType(item.filename) + (id==='guide' ? '; charset=utf-8' : ''),
    'Content-Disposition':`attachment; filename="${item.filename}"; filename*=UTF-8''${encodeURIComponent(item.filename)}`,
    ETag:`"${item.sha256}"`,
  });
  const condition=request.headers.get('if-range');
  const range = condition && condition!==headers.get('etag') ? null : request.headers.get('range');
  let start=0, end=item.bytes-1;
  if (range) {
    const m = range.match(/^bytes=(\d*)-(\d*)$/);
    if (m) {
      start = m[1] ? Number(m[1]) : Math.max(item.bytes-Number(m[2]),0);
      if (m[1] && m[2]) end = Math.min(Number(m[2]),end);
    }
    if (!m || start > end) {
      headers.set('Content-Range',`bytes */${item.bytes}`);
      return new Response(null,{status:416,headers});
    }
    headers.set('Content-Length',String(end-start+1));
    headers.set('Content-Range',`bytes ${start}-${end}/${item.bytes}`);
  } else {
    headers.set('Content-Length',String(item.bytes));
  }
  const opts={headers,status:range ? 206:200};
  if (head) return new Response(null,opts);
  const stream = createReadStream(locationOf(id),{start,end, signal:request.signal});
  return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>,opts);
}
export {GET as HEAD};
