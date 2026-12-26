import { defaults, instagramError, instagramHandle, optionalContactFields, phoneNumber } from '@/lib/store';
import { assets, check, chats, localPhoto, now, say, session, validCode } from './model.mjs';

const customers = [
  {...session.profile, blocked:false, createdAt:now(1800)},
  {id:'two', role:'customer', firstName:'علی', lastName:'مرادی', username:'ali.demo', phone:'0935•••6108', blocked:false, createdAt:now(4300)},
  {id:'three', role:'customer', firstName:'نگار', lastName:'مهر', username:'negar.demo', phone:'0917•••0725', blocked:false, createdAt:now(6300)},
];
say('two',false,'مدل رویال در رنگ گردویی هم موجود است؟',42,null,false);
say('three',false,'می‌خواهم برای اندازه‌گیری هماهنگ کنم.',123);
say('three',true,'حتماً. لطفاً عکس چهارچوب ورودی را بفرستید.',112);
const feedback = [
  ['وب‌سایت',5,'مقایسهٔ طرح‌ها در گوشی راحت بود.'],
  ['محصولات',4,'ترکیب مشکی و طلایی مدل اونیکس را پسندیدم.'],
  ['پشتیبانی',5,'راهنمایی دربارهٔ ابعاد چهارچوب دقیق بود.'],
  ['خدمات پس از فروش',4,'زمان هماهنگی برای نصب مناسب بود.'],
].map(([category,rating,text],i) => ({id:i+1, firstName:customers[i]?.firstName, lastName:customers[i]?.lastName, rating, category, question:defaults.surveyQuestion, text, createdAt:now(i*1440+70)}));
const media = [
  ['stone','ورودی سنگی','/images/entrance.jpg'],['white','درب سفید','/images/ivory.webp'],['wood','درب گردویی','/images/royal.webp'],
].map(([id,code,path],i)=>{assets.set('/api/media/'+id,assets.get(path)); return {id,code,createdAt:now(3500+i*140)};});
function threads() {
  return customers.flatMap(user => {
    const list = chats.get(user.id);
    const last = list?.at(-1);
    return last ? [{...user,latest:last.createdAt,lastMessage:last.text,unread:list.filter(m=>!m.byAdmin && !m.seen).length}] : [];
  }).sort((a,b)=>b.latest.localeCompare(a.latest));
}
function publish(data) {
  const {products} = data;
  const settings = {instagram:session.store.settings.instagram, ...data.settings};
  check(Object.keys(defaults).every(k => typeof settings[k] === 'string' && (optionalContactFields.includes(k) || settings[k].trim())), 'لطفاً همهٔ قسمت‌های ضروری را کامل کنید.');
  const clean = Object.fromEntries(Object.keys(defaults).map(k=>[k,settings[k].trim()]));
  const instagram = instagramHandle(clean.instagram);
  check(instagram !== null, instagramError);
  clean.instagram = instagram;
  for (const k of ['phone','secondPhone']) {
    clean[k] = phoneNumber(clean[k]);
    check((k==='secondPhone' && !clean[k]) || /^0\d{9,10}$/.test(clean[k]),'شماره تماس معتبر نیست.');
  }
  check(!clean.email || /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(clean.email),'رایانامه معتبر نیست.');
  check(Array.isArray(products) && products.length<=100 && products.every(p=>['name','style','color','code','image','description'].every(k=>typeof p?.[k]==='string' && p[k].trim())), 'فهرست محصولات معتبر نیست.');
  check(new Set(products.map(p=>validCode(p.code))).size===products.length,'کد هر مدل باید یکتا باشد.');
  check([clean.hero,clean.background,clean.logo,...products.map(p=>p.image)].every(src=>assets.has(src) && !src.startsWith('/api/chat/')), 'تصاویر را از کتابخانه انتخاب کنید.');
  session.store={settings:clean,products,revision:session.store.revision+1};
  return session.store;
}
function remove(list,id) {
  const idx=list.findIndex(row=>row.id===id);
  if (idx !== -1) list.splice(idx,1);
}
function setCode(input,except) {
  const code = input?.trim();
  check(code && !media.some(file=>file.code===code && file.id!==except),'یک کد یکتا برای فایل وارد کنید.');
  return code;
}
export function simulate(view,data) {
  if (view==='threads') return threads();
  if (view==='customers') return customers.map(c=>({...c}));
  if (view==='feedback') return [...feedback];
  if (view==='media') return media.map(m=>({...m}));
  if (data instanceof FormData) {
    const saved = {id:'local-'+Date.now(),code:setCode(data.get('code')),createdAt:now()};
    assets.set('/api/media/'+saved.id,localPhoto(data.get('photo')));
    media.unshift(saved); return saved;
  }
  switch(data.action) {
    case 'publish': return publish(data);
    case 'seen': for(const m of chats.get(data.thread)||[]) if (!m.byAdmin && m.id<=data.id) m.seen=true; break;
    case 'delete-feedback': remove(feedback,data.id); break;
    case 'delete-message': remove(chats.get(data.thread)||[],data.id); break;
    case 'delete-chat': chats.delete(data.thread); break;
    case 'block': customers.find(c=>c.id===data.id).blocked=data.blocked; break;
    case 'rename-media': media.find(m=>m.id===data.id).code=setCode(data.code,data.id); break;
    case 'delete-media': {
      const path='/api/media/'+data.id;
      const {settings,products}=session.store;
      check(![settings.hero,settings.logo,settings.background,...products.map(p=>p.image)].includes(path),'ابتدا این عکس را در تنظیمات یا محصولات جایگزین کنید.');
      remove(media,data.id); assets.delete(path); break;
    }
    default: check(false,'این گزینه فقط در سایت اصلی فعال است.');
  }
  return {ok:true};
}
