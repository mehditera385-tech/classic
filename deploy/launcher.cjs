'use strict';
// Distributed as app.js. Works as a Passenger startup file or a plain Node process.
const fs = require('node:fs');
const path = require('node:path');
const base = __dirname;
let initializer;

function abort(reason) {
  console.error(`کلاسیک درب: ${reason}`);
  process.exitCode = 1;
}
function connectString() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL.trim();
  const {PGHOST, PGPORT='5432', PGDATABASE, PGUSER, PGPASSWORD} = process.env;
  if (!PGHOST || !PGUSER || !PGDATABASE || !PGPASSWORD) return '';
  if (!/^[a-z0-9_.-]+$/i.test(PGHOST) || !/^\d{1,5}$/.test(PGPORT)) return '';
  return `postgresql://${encodeURIComponent(PGUSER)}:${encodeURIComponent(PGPASSWORD)}@${PGHOST}:${PGPORT}/${encodeURIComponent(PGDATABASE)}`;
}
async function launch() {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 22 || typeof process.loadEnvFile !== 'function') return abort('در پنل هاست Node.js نسخهٔ ۲۲ یا ۲۴ را انتخاب کنید.');
  process.chdir(base);
  if (fs.existsSync(path.join(base, 'host.env'))) process.loadEnvFile(path.join(base, 'host.env'));
  const connection = connectString();
  if (!/^postgres(ql)?:\/\//i.test(connection)) return abort('متغیر DATABASE_URL را در تنظیمات برنامه یا فایل خصوصی host.env وارد کنید.');
  process.env.DATABASE_URL = connection;
  process.env.NODE_ENV = 'production';
  process.env.NEXT_TELEMETRY_DISABLED = '1';
  process.env.CLASSIC_PREVIEW_LANDING = 'store';
  process.env.CLASSIC_HOSTED = '1';
  process.env.HOSTNAME = process.env.BIND_HOST || '127.0.0.1';
  process.env.PORT ||= '3000';
  initializer = require('./bootstrap.cjs');
  if (process.argv.includes('--provision-vps')) return initializer.provision();
  if (process.platform !== 'linux' || process.arch !== 'x64' || !process.report?.getReport().header.glibcVersionRuntime) {
    return abort('نسخهٔ آماده مخصوص لینوکس x64 با glibc است. روی سیستم دیگر از بستهٔ کد منبع استفاده کنید.');
  }
  if (!fs.existsSync(path.join(base, 'runtime/.next/BUILD_ID'))) return abort('فایل‌های اجرایی کامل نیستند. ZIP را همراه پوشهٔ مخفی runtime/.next استخراج کنید.');
  try {
    const sharp = require('./runtime/node_modules/sharp');
    if (!sharp.versions.vips) throw new Error();
  } catch { return abort('پردازش تصویر آماده نیست. سازگاری نسخهٔ لینوکس، پردازنده و کامل بودن runtime را بررسی کنید.'); }
  const renew = process.argv.includes('--renew-owner');
  await initializer.initialize(base, renew);
  delete process.env.CLASSIC_SETUP_KEY;
  if (renew || process.argv.includes('--prepare')) return;
  require('./runtime/server.js');
}
launch().catch(error => {
  if (initializer && error instanceof initializer.SetupError) return abort(error.message);
  const code = error?.cause?.code || error?.code;
  const descriptions = {
    '42P07': 'این پایگاه داده از قبل جدول دارد. از یک پایگاه خالی اختصاصی استفاده کنید و هیچ جدول قبلی را پاک نکنید.',
    '42501': 'مجوز ساخت جدول یا شِما کافی نیست. مالک پایگاه داده یا پشتیبانی باید دسترسی لازم را بدهد.',
    '28P01': 'نام کاربری یا رمز پایگاه داده اشتباه است.',
    '3D000': 'پایگاه داده پیدا نشد. نام کامل آن را در پنل بررسی کنید.',
    'ECONNREFUSED': 'اتصال به PostgreSQL برقرار نشد. آدرس و درگاه را بررسی کنید.',
    'ENOTFOUND': 'نشانی سرور پایگاه داده پیدا نشد.',
    'EACCES': 'مجوز خواندن یا نوشتن فایل‌ها کافی نیست.',
    'MODULE_NOT_FOUND': 'فایل‌های برنامه کامل نیستند. بسته را دوباره استخراج کنید.',
  };
  // Do not send rejected connection strings, enrollment keys or SQL to logs.
  abort(descriptions[code] || 'راه‌اندازی انجام نشد. تنظیمات خصوصی، گواهی اتصال به پایگاه داده و راهنمای نصب را بررسی کنید.');
});
