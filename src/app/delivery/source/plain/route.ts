import {getSnapshot} from '../catalog';
import {bookName,collectionBody,programName} from '../text';

export const runtime='nodejs';
export const dynamic='force-dynamic';

// Inline text with no navigation to a private host and no download attribute.
// Browsers can select it natively even with scripting and popups disabled.
export async function GET(request:Request){
  const snapshot=await getSnapshot();
  const search=new URL(request.url).searchParams;
  const view=search.get('view');
  const headers = new Headers({
    'Content-Type':'text/plain; charset=utf-8',
    'X-Content-Type-Options':'nosniff',
    'Cache-Control':'private, no-store, no-transform',
    'Content-Security-Policy':"default-src 'none'; base-uri 'none'; form-action 'none'",
    'Referrer-Policy':'no-referrer',
    'X-Robots-Tag':'noindex, noarchive, nofollow',
    'Cross-Origin-Resource-Policy':'same-origin',
  });
  const missing=()=>new Response('فایل پیدا نشد.',{status:404,headers});
  if(!snapshot) return missing();
  const files=snapshot.files;
  if(view==='quick'||view==='book'||view==='images'){
    const name=view==='book'?bookName:programName(view==='images')+'.txt';
    headers.set('Content-Disposition',`inline; filename="${name}"`);
    return new Response(collectionBody(files,view),{headers});
  }
  const index=search.get('file');
  if(view || !index || !/^[1-9]\d{0,2}$/.test(index)) return missing();
  const file=files[Number(index)-1];
  if(!file)return missing();
  headers.set('Content-Disposition',`inline; filename="file-${file.meta.id}.txt"`);
  return new Response(file.body,{headers});
}
