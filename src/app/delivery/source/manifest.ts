// This list describes the deployable store, not the preview workspace. Paths
// are only ever resolved in the checked source snapshot, never against cwd.
type Folder = { name:string; prefix:string; files:[string,string][] };
export const folders:Folder[] = [
  { name:'صفحه‌های سایت',prefix:'src/app/(store)/',files:[
    ['page.tsx','صفحهٔ اصلی'],
    ['products/page.tsx','محصولات'],
    ['about/page.tsx','دربارهٔ ما'],
    ['contact/page.tsx','تماس با ما'],
    ['support/page.tsx','پشتیبانی'],
    ['survey/page.tsx','نظرسنجی'],
    ['register/page.tsx','ثبت‌نام'],
    ['login/page.tsx','ورود'],
    ['account/page.tsx','حساب کاربری'],
    ['layout.tsx','چیدمان فروشگاه'],
  ]},
  { name:'ساختار سایت',prefix:'src/',files:[
    ['app/layout.tsx','قالب اصلی و فونت‌ها'],['app/not-found.tsx','صفحهٔ پیدا نشد'],['app/error.tsx','خطاهای سایت'],
    ['app/robots.ts','راهنمای موتور جست‌وجو'],['app/sitemap.ts','نقشهٔ سایت'],['proxy.ts','تنظیمات درخواست‌ها'],['workspace.ts','محیط اجرای سایت'],
  ]},
  { name:'اجزای رابط کاربری',prefix:'src/components/',files:[
    ['shell.tsx','منو و پاورقی'],['presentation.tsx','نشان‌ها و مزایا'],['catalog.tsx','نمایش محصولات'],['dialog.tsx','پنجره‌ها و پیام‌ها'],
    ['fields.tsx','فیلدهای فرم'],['member.tsx','ورود و عضویت'],['chat.tsx','گفت‌وگو'],['survey.tsx','فرم نظرسنجی'],
  ]},
  { name:'استایل‌ها',prefix:'src/',files:[
    ['app/globals.css','استایل پایه'],['app/shop.css','فروشگاه'],['app/home.css','صفحهٔ اصلی'],['app/catalog.css','محصولات'],
    ['app/information.css','تماس و معرفی'],['app/forms.css','فرم‌ها'],['components/chat.css','گفت‌وگو'],['app/daftar-kd/office.css','پنل مدیریت'],
  ]},
  { name:'پنل مدیریت',prefix:'src/',files:[
    ['app/daftar-kd/page.tsx','صفحهٔ مدیریت'],['components/office/gate.tsx','ورود مدیر'],['components/office/office.tsx','میز مدیریت'],
    ['components/office/common.tsx','ابزارهای مشترک'],['components/office/editor.tsx','ویرایشگر'],['components/office/media.tsx','کتابخانهٔ عکس‌ها'],
    ['components/office/relations.tsx','پیام‌ها و مشتریان'],['components/office/security.tsx','امنیت مدیر'],
  ]},
  { name:'مسیرهای سرور',prefix:'src/app/api/',files:[
    ['account/route.ts','حساب و ورود'],['chat/route.ts','گفت‌وگو'],['chat/status/route.ts','پیام‌های خوانده‌نشده'],
    ['chat/photo/[id]/route.ts','عکس خصوصی'],['survey/route.ts','ثبت نظر'],['media/[id]/route.ts','تصاویر عمومی'],
    ['manage/auth/route.ts','احراز هویت مدیر'],['manage/route.ts','عملیات مدیریت'],['health/route.ts','سلامت سرور'],
  ]},
  { name:'منطق برنامه',prefix:'src/lib/',files:[
    ['store.ts','اطلاعات و مدل‌های پیش‌فرض'],['client.ts','ارتباط با سرور'],['server/auth-api.ts','ورود و ثبت‌نام'],
    ['server/identity.ts','نشست‌ها'],['server/factor.ts','ورود دومرحله‌ای'],['server/content.ts','محتوای سایت'],
    ['server/photos.ts','پردازش عکس‌ها'],['server/guard.ts','اعتبارسنجی درخواست'],['server/public-origin.ts','دامنهٔ اصلی'],
  ]},
  { name:'پایگاه داده',prefix:'',files:[
    ['src/db/index.ts','اتصال به دیتابیس'],['src/db/schema.ts','تعریف جدول‌ها'],['drizzle.config.ts','تنظیمات دیتابیس'],
    ['deploy/migrations/0000_classic_door.sql','ساخت جدول‌ها'],['deploy/migrations/meta/0000_snapshot.json','وضعیت جدول‌ها'],
    ['deploy/migrations/meta/_journal.json','ترتیب مهاجرت‌ها'],
  ]},
  { name:'تنظیمات پروژه',prefix:'',files:[
    ['package.json','بسته‌ها و فرمان‌ها'],['package-lock.json','قفل نسخه‌های وابستگی'],['tsconfig.json','تایپ‌اسکریپت'],
    ['next.config.ts','تنظیمات نکست'],['postcss.config.mjs','پردازش استایل'],['eslint.config.mjs','بررسی کد'],['.gitignore','فایل‌های خصوصی و تولیدی'],
  ]},
  { name:'لوگو و تصاویر',prefix:'public/',files:[
    ['emblem.svg','لوگوی کلاسیک درب'],['images/entry-wide.webp','تصویر اصلی سایت'],['images/entrance.jpg','تصویر ورودی'],
    ['images/showroom.jpg','پس‌زمینهٔ ویترین'],['images/ivory.webp','مدل الیزه'],['images/line.webp','مدل آرتان'],
    ['images/royal.webp','مدل رویال'],['images/onyx.webp','مدل اونیکس'],
  ]},
  { name:'نصب و راه‌اندازی',prefix:'',files:[
    ['deploy/initialize.ts','ساخت بانک و کلید مدیر'],['deploy/bootstrap.ts','راه‌اندازی اولیه'],['deploy/launcher.cjs','راه‌انداز هاست'],
    ['deploy/host.env.example','نمونهٔ تنظیمات محیط'],['deploy/production.ts','نسخهٔ نهایی'],['deploy/drizzle.config.ts','پیکربندی دیتابیس هنگام نصب'],
    ['deploy/compose.yaml','سرویس‌های داکر'],['deploy/Caddyfile','دامنه و گواهی'],['deploy/install.sh','نصب روی سرور مجازی'],
    ['deploy/backup.sh','پشتیبان‌گیری'],['scripts/package-host.mjs','ساخت نسخهٔ اجرایی'],
  ]},
  { name:'راهنماها',prefix:'',files:[
    ['MANAGEMENT.md','راهنمای پنل'],['START-HERE.html','راهنمای نصب آفلاین'],['deploy/guide.html','قالب راهنمای نصب'],
  ]},
];

export type Entry = {
  id:number; folder:number; path:string; name:string; title:string;
  kind:string; syntax:string; image:boolean; lines:number; bytes:number;
};
export type SourceFile = {meta:Entry; body:string; hash:string};
const byExtension:Record<string,[string,string]>={
  tsx:['TSX','tsx'], ts:['TS','typescript'], json:['JSON','json'], css:['CSS','css'],
  mjs:['JS','javascript'], cjs:['JS','javascript'], svg:['SVG','xml'], jpg:['JPG','base64'],
  webp:['WEBP','base64'], sql:['SQL','sql'], html:['HTML','html'], md:['MD','markdown'],
  sh:['SH','bash'], yaml:['YAML','yaml'], gitignore:['Git','text'],example:['ENV','ini'],
};
export const manifest = folders.flatMap(({prefix,files},folder)=>files.map(([name,title])=>{
  const [kind,syntax] = byExtension[name.split('.').at(-1) || ''] ?? ['Config','text'];
  return {path:prefix+name,name,title,folder,kind,syntax,image:syntax==='base64'};
}));
export function countLines(body:string) {
  const n=body.split('\n').length;
  return body.endsWith('\n')?n-1:n;
}
export const root='/delivery/source';
export const address=(id:number)=>`${root}?file=${id}`;
export const fa=(n:number)=>n.toLocaleString('fa-IR',{useGrouping:false,maximumFractionDigits:1});
export function sizeLabel(n:number) {
  if(n<1024) return `${fa(n)} بایت`;
  if(n<1048576) return `${fa(n/1024)} کیلوبایت`;
  return `${fa(n/1048576)} مگابایت`;
}
