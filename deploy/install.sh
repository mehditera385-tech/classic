#!/usr/bin/env bash
# For one dedicated, directly connected Linux x64 VPS with Docker Compose v2.
set -euo pipefail
cd -- "$(dirname -- "$0")"
umask 077
fail() { printf 'خطا: %s\n' "$1" >&2; exit 1; }
[[ $(uname -sm) == 'Linux x86_64' ]] || fail 'این بسته برای سرور لینوکسی x64 است.'
command -v docker >/dev/null || fail 'ابتدا نصب Docker و Compose را به پشتیبانی سرور بسپارید.'
docker compose version >/dev/null 2>&1 || fail 'Docker Compose v2 لازم است.'
command -v openssl >/dev/null || fail 'ابزار openssl لازم است.'
[[ -r runtime/.next/BUILD_ID && -f bootstrap.cjs && -f app.js && -f compose.yaml ]] || fail 'همهٔ فایل‌ها را بدون تغییر ساختار از ZIP خارج کنید.'
if [[ "$PWD" == */public_html* || "$PWD" == */htdocs* ]]; then fail 'پوشه باید خارج از دسترس عمومی وب باشد.'; fi
mkdir -p private
chmod 700 private
settings=private/server.env
unset CLASSIC_OWNER_VERIFIER
if [[ -f owner.sha256 ]]; then
  CLASSIC_OWNER_VERIFIER=$(<owner.sha256)
  [[ $CLASSIC_OWNER_VERIFIER =~ ^[0-9a-f]{64}$ ]] || fail 'شناسهٔ فعال‌سازی معتبر نیست. دوباره از فایل اصلی استخراج کنید.'
  export CLASSIC_OWNER_VERIFIER
fi
docker info >/dev/null 2>&1 || fail 'سرویس Docker در دسترس نیست. اتصال و دسترسی حساب سرور به Docker را بررسی کنید.'
if [[ -f $settings ]]; then
  grep -Eq '^DB_ROOT=[a-f0-9]{64}$' "$settings" && grep -Eq '^DB_APP=[a-f0-9]{64}$' "$settings" && grep -Eq '^SITE_DOMAIN=[a-z0-9.-]+$' "$settings" || fail 'تنظیمات نصب قبلی کامل نیست. اصل private/server.env را از نسخهٔ پشتیبان بازیابی کنید.'
  [[ -f private/owner-key.txt || -f owner.sha256 ]] || docker volume inspect classic-door_store_data >/dev/null 2>&1 || fail 'حجم داده و کلید نصب پیدا نشدند؛ ابتدا وضعیت پشتیبان را بررسی کنید.'
else
  if [[ -e private/owner-key.txt || -e private/server.tmp || -e host.env ]] || docker volume inspect classic-door_store_data >/dev/null 2>&1; then
    fail 'نشانه‌های نصب قبلی پیدا شد. تنظیمات خصوصی و پشتیبان را بررسی کنید؛ نصب مجدد متوقف شد.'
  fi
  read -rp 'نام دامنه بدون www و https را وارد کنید: ' domain
  domain=${domain,,}
  domain=${domain#www.}
  [[ ${#domain} -le 249 && "$domain" =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$ ]] || fail 'نام دامنه معتبر نیست. دامنهٔ فارسی را با نام ASCII آن وارد کنید.'
  db_root=$(openssl rand -hex 32)
  db_app=$(openssl rand -hex 32)
  printf 'SITE_DOMAIN=%s\nDB_ROOT=%s\nDB_APP=%s\n' "$domain" "$db_root" "$db_app" > private/server.tmp
  mv private/server.tmp "$settings"
  if [[ ! -f owner.sha256 ]]; then
    openssl rand -hex 24 > private/owner-key.txt
  fi
fi
chmod 600 "$settings"
args=(docker compose --env-file "$settings" -f compose.yaml)
unset DB_APP DB_ROOT SITE_DOMAIN CLASSIC_SETUP_KEY
renew=0
if [[ ${1:-} == '--renew-owner' ]]; then
  renew=1
  openssl rand -hex 24 > private/owner-next.txt
  CLASSIC_SETUP_KEY=$(<private/owner-next.txt)
elif [[ -f private/owner-key.txt ]]; then
  CLASSIC_SETUP_KEY=$(<private/owner-key.txt)
fi
export CLASSIC_SETUP_KEY
"${args[@]}" config --quiet
if ((renew)); then
  "${args[@]}" run --rm --no-deps site node app.js --renew-owner
  mv private/owner-next.txt private/owner-key.txt
fi
"${args[@]}" up -d --wait --wait-timeout 240
"${args[@]}" exec -T site node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" || fail 'سلامت سرویس داخلی تأیید نشد.'
printf '%s\n' 'سرویس داخلی آماده است. وضعیت دامنه و HTTPS را جداگانه بررسی کنید.'
if [[ -f private/owner-key.txt ]]; then
  printf '%s\n' 'کلید یک‌بارمصرف مدیر جدید در private/owner-key.txt است. پس از فعال‌سازی این فایل را حذف کنید. به server.env دست نزنید.'
elif [[ -f owner.sha256 ]]; then
  printf '%s\n' 'در نصب تازه، کلید داخل ADMIN-KEY.txt کنار ZIP هاست را روی دستگاه خودتان بخوانید؛ این فایل را آپلود نکنید.'
fi
