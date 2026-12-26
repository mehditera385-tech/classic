import {after} from 'next/server';
import {artifacts} from '../files';
import {readVerifiedFiles} from '../private-server';
import {respond,check,json,limit,RequestError} from '@/lib/server/guard';
import {lockedPackage,lockedSource} from './package';
import {consent,sourceConsent} from './protocol';
import {connect,available,report} from './sender';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=1260;
let preparing=0;

export function POST(request:Request) {
  return respond(request,async()=>{
    const catalog=await artifacts();
    check(catalog,'دریافت فایل در این محیط فعال نیست.',404);
    const data=await json(request,512);
    if (data.action==='status' || data.action==='stop') {
      check(typeof data.id==='string' && /^[a-f0-9]{48}$/.test(data.id),'درخواست نامعتبر است.');
      return report(data.id,data.action==='stop');
    }
    const sourceOnly=data.action==='source' && data.consent===sourceConsent;
    check(sourceOnly || (data.action==='open' && data.consent===consent),'برای ساخت لینک، انتقال رمزدار را تأیید کنید.',400);
    await limit(request,'delivery-temporary-archive',6,600);
    check(!preparing && available(),'یک انتقال دیگر در حال انجام است. کمی بعد دوباره تلاش کنید.',429);
    preparing++;
    try {
      const {encrypted,passphrase}=sourceOnly
        ? await lockedSource(request.signal)
        : await lockedPackage(await readVerifiedFiles(catalog,request.signal),request.signal);
      const {id,url,closed}=await connect(encrypted,request.signal,sourceOnly?'source':'owner');
      after(()=>closed);
      return Response.json({id,url,passphrase,size:encrypted.length,...report(id)},{headers:{
        'Cache-Control':'private, no-store, no-transform, max-age=0',
        'X-Robots-Tag':'noindex, noarchive, nofollow',
        'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
      }});
    } catch {
      throw new RequestError('به سرویس انتقال متصل نشدیم. فایل نصب همچنان در پوشهٔ downloads پروژه هست.',503);
    } finally {preparing--;}
  });
}
