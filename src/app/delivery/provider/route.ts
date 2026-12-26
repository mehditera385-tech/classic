import {after} from 'next/server';
import {limit,RequestError} from '@/lib/server/guard';
import {artifacts} from '../files';
import {readVerifiedArtifact} from '../private-server';
import {lockedInstaller} from '../locked/package';
import {available,connect,report} from '../locked/sender';
import {approval,installationMessage, type InstallerMessage} from './message';
import {takeTicket} from './request';
import {paperResponse} from './paper';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=1260;
const privacy={
  'Cache-Control':'private, no-store, no-transform, max-age=0',
  'X-Robots-Tag':'noindex, noarchive, nofollow',
  'X-Content-Type-Options':'nosniff',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer',
};
let building=false;

// A traditional small, same-tab HTML form works before hydration and without
// script or download permissions. Only an explicit click can mint a ticket.
async function parseForm(request:Request) {
  const invalid=new RequestError('فرم معتبر نیست. به صفحهٔ تحویل برگردید.');
  if(!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) throw invalid;
  const reader=request.body?.getReader();
  if(!reader) throw invalid;
  const chunks:Uint8Array[]=[];
  let bytes=0;
  for(;;) {
    const part=await reader.read();
    if(part.done) break;
    bytes+=part.value.byteLength;
    if(bytes>512) {await reader.cancel();throw invalid;}
    chunks.push(part.value);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

export async function POST(request:Request) {
  const json=request.headers.get('accept')==='application/json';
  let reserved=false;
  try {
    const catalog=await artifacts();
    if (!catalog) throw new RequestError('این امکان فقط در محیط تحویل فعال است.',404);
    const fields=await parseForm(request);
    if (fields.get('action')==='cancel') {
      const id=fields.get('id');
      if (!id || !/^[a-f0-9]{48}$/.test(id)) throw new RequestError('شناسهٔ انتقال معتبر نیست.');
      const state=report(id,true);
      if (json) return Response.json(state,{headers:privacy});
      const info=state.phase==='sent'?'فایل قبلاً دریافت شده است.':state.phase==='cancelled'?'انتقال لغو شد.':'لینک دیگر فعال نیست.';
      return paperResponse(privacy,null,info,200);
    }
    if (fields.get('consent')!==approval || !takeTicket(fields.get('ticket'))) {
      throw new RequestError('این فرم قبلاً استفاده شده یا مهلتش تمام شده است. صفحهٔ تحویل را دوباره باز کنید.',403);
    }
    await limit(request,'hosting-provider-archive',6,600);
    if(building || !available()) throw new RequestError('چند انتقال در حال انجام است. چند دقیقه بعد دوباره امتحان کنید.',429);
    building=reserved=true;
    const host=await readVerifiedArtifact(catalog,request.signal,'host');
    const {encrypted,passphrase}=await lockedInstaller(host,request.signal);
    const {url,id,closed}=await connect(encrypted,request.signal,'installer');
    after(()=>closed);
    const state=report(id);
    const until=new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(Date.now()+state.secondsLeft*1000);
    const data:InstallerMessage={id,...state,until,message:installationMessage(url,passphrase,until)};
    return json ? Response.json(data,{headers:privacy}) : paperResponse(privacy,data);
  } catch(err) {
    const status=err instanceof RequestError?err.status:503;
    const error=err instanceof RequestError?err.message:'ساخت لینک ممکن نشد. فایل نصب در پوشهٔ downloads پروژه هم موجود است.';
    return json ? Response.json({error},{headers:privacy,status}) : paperResponse(privacy,null,error,status);
  } finally {if(reserved) building=false;}
}
