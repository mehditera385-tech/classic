import Link from 'next/link';
import { ChevronLeft, ExternalLink, FileCode2, Images, Layers, LockKeyhole, Server } from 'lucide-react';
import { address, fa, root } from './manifest';

export function GitMark(){
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="19" height="19" fill="currentColor">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/>
  </svg>;
}
export function Guide({count,images}:{count:number;images:number}) {
  return <div className="s-guides">
    <section className="s-panel">
      <h2><FileCode2 size={22}/>ساخت دستی فایل‌ها</h2>
      <p>در گیت‌هاب یک مخزن خصوصی بسازید. در مخزن، از <bdi>Add file</bdi> گزینهٔ <bdi>Create new file</bdi> را انتخاب کنید.</p>
      <p>کنار مسیر، دکمهٔ کپی را بزنید. مسیر کامل را از ریشهٔ مخزن با پوشه‌ها و نام فایل ایجاد کنید. اگر ویرایشگر اجازهٔ وارد کردن مسیر با یک بار چسباندن را نداد، نام هر پوشه و سپس علامت <bdi>/</bdi> را وارد کنید.</p>
      <p>«کپی کد» را بزنید و فقط محتوای همان فایل را در ویرایشگر بچسبانید. تغییرات را با <bdi>Commit changes</bdi> ثبت کنید و به فایل بعدی بروید. شمارهٔ خط و عنوان را وارد نکنید.</p>
      <p>این سایت <bdi>Next.js</bdi> است. صفحهٔ اصلی در <bdi>src/app/(store)/page.tsx</bdi> قرار دارد؛ نیازی به ساخت <bdi>index.html</bdi> نیست.</p>
      <Link prefetch={false} href={address(1)} className="s-inline">اولین فایل<ChevronLeft size={16}/></Link>
    </section>
    <section className="s-panel">
      <h2><Layers size={22}/>راه سریع با یک فایل</h2>
      <p>برای انتقال تمام {fa(count)} فایل، از جمله عکس‌ها، «انتقال یک‌جا» را انتخاب کنید. متن آن را در یک فایل خالی با نام <bdi>classic-door.mjs</bdi> در ویرایشگر رایانه یا <bdi>GitHub Codespaces</bdi> ذخیره کنید. آن را در ترمینال نچسبانید.</p>
      <p>در پوشهٔ خالی با <bdi>Node.js</bdi> نسخهٔ ۲۲ یا ۲۴، فرمان نمایش‌داده‌شده در همان صفحه را بعد از بررسی متن اجرا کنید. ابزار فقط فایل‌های مشخص‌شده را می‌نویسد و فایل متفاوتی را جایگزین نمی‌کند. سپس تغییرات را در گیت‌هاب ثبت کنید.</p>
      <p>اگر کپی کامل برای گوشی سنگین است، «کپی بخش‌به‌بخش» را بزنید و تکه‌ها را به‌ترتیب در همان فایل بگذارید. برای توقف، آخرین شمارهٔ بخش را یادداشت کنید.</p>
      <Link prefetch={false} href={root+'?view=quick'} className="s-inline">انتقال یک‌جا<ChevronLeft size={16}/></Link>
    </section>
    <section className="s-panel">
      <h2><Images size={22}/>تصاویر و متن کامل</h2>
      <p>از {fa(count)} فایل، {fa(count-images)} مورد متنی‌اند و {fa(images)} عکس به‌صورت <bdi>Base64</bdi> نشان داده می‌شوند. این متن را با پسوند <bdi>.jpg</bdi> یا <bdi>.webp</bdi> ذخیره نکنید. در انتقال دستی، برای ساخت هر هفت تصویر از ابزار «بازسازی تصاویر» استفاده کنید.</p>
      <p>لوگو یک فایل متنی در مسیر <bdi>public/emblem.svg</bdi> است. اگر کپی خودکار بسته است، متن ساده را انتخاب کنید و از منوی «کپی» دستگاه استفاده کنید. فایل متنی <bdi>downloads/PROJECT-FILES.md</bdi> نیز تمام بلوک‌ها و مسیرها را یکجا دارد.</p>
      <Link prefetch={false} href={root+'?view=images'} className="s-inline">بازسازی تصاویر<ChevronLeft size={16}/></Link>
    </section>
    <section className="s-panel">
      <h2><Server size={22}/>اجرا روی سرور</h2>
      <p>گیت‌هاب محل نگهداری کدهاست. <bdi>GitHub Pages</bdi> به‌تنهایی ورود، پیام‌ها و پایگاه دادهٔ این سایت را اجرا نمی‌کند. سرور <bdi>Node.js</bdi> و پایگاه دادهٔ اختصاصی <bdi>PostgreSQL</bdi> لازم است.</p>
      <p>آدرس اتصال واقعی را فقط به‌صورت متغیر خصوصی <bdi>DATABASE_URL</bdi> در محیط سرور تنظیم کنید. از پوشهٔ پروژه، وابستگی‌ها را با <bdi>npm ci</bdi> نصب کنید، برای نصب تازه <bdi>npx tsx deploy/initialize.ts</bdi> را اجرا و سپس با <bdi>npm run build</bdi> و <bdi>npm start</bdi> سایت را راه‌اندازی کنید. راهنمای کامل در <bdi>START-HERE.html</bdi> است.</p>
      <p><LockKeyhole size={15}/> اطلاعات خصوصی، کلید مدیر، توکن، فایل <bdi>.env</bdi> و نسخهٔ پشتیبان پایگاه داده را حتی در مخزن خصوصی قرار ندهید. در نصب معمولی کلیدِ یک‌بارمصرفِ تازه روی هاست در <bdi>private/owner-key.txt</bdi> ایجاد می‌شود.</p>
      <Link prefetch={false} href="/delivery" className="s-inline">روش‌های نصب و تحویل<ChevronLeft size={16}/></Link>
    </section>
    <div className="s-official"><a target="_blank" rel="noopener noreferrer" href="https://github.com/new"><GitMark/>ساخت مخزن در گیت‌هاب<ExternalLink size={15}/></a><a target="_blank" rel="noopener noreferrer" href="https://docs.github.com/en/codespaces/quickstart">راهنمای رسمی Codespaces<ExternalLink size={15}/></a></div>
  </div>;
}
