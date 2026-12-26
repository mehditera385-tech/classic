import type {Phase} from '../locked/protocol';

export const approval='share-only-verified-installer-with-ppng-v1';
export const messagePath='/delivery/provider';
export const readinessMessage='سلام، برای نصب سایت کلاسیک درب به کمک نیاز دارم. آیا می‌توانید همین حالا یک ZIP رمزدار ۱۷ مگابایتی را از لینک یک‌بارمصرف بگیرید و روی هاست لینوکس x64 با Node.js 22 یا 24 و PostgreSQL نصب کنید؟ لینک فقط پنج دقیقه برای شروع دریافت معتبر است. لطفاً وقتی آماده شدید خبر بدهید.';
export type InstallerMessage={id:string; message:string; phase:Phase; secondsLeft:number; until:string};

// No activation codes, private bundles, configuration data or usernames belong
// in this template. It may be pasted into a private hosting support channel.
export function installationMessage(url:string,passphrase:string,until:string) {
  return [
    `سلام، لطفاً فایل نصب کلاسیک درب را همین حالا دریافت کنید. لینک فقط یک بار و برای شروع دریافت تا ساعت ${until} به وقت ایران معتبر است.`,
    url,
    'رمز ZIP بیرونی برای 7-Zip یا WinRAR:',
    passphrase,
    'فقط classic-door-host.zip داخل آن را بیرون public_html استخراج کنید. ریشهٔ برنامه: classic-door، فایل شروع: app.js، حالت: Production، مسیر دامنه: /. روی لینوکس x64 و Node.js 22 یا 24 اجرا شود. نیازی به npm install یا ساخت مجدد نیست.',
    'لطفاً یک بانک خالی و اختصاصی PostgreSQL با مجوز ایجاد جدول و شِما بسازید و DATABASE_URL را در تنظیمات خصوصی برنامه قرار دهید. در صورت وجود نصب قبلی، پیش از هر تغییری هماهنگ کنید. کلید مدیر و رمزها را در پیام نفرستید. پس از تأیید دامنه، اتصال دامنه و SSL را هم بررسی کنید.',
  ].join('\n');
}
