#!/usr/bin/env bash
# VPS only. Back up the managed database including all chat and catalog images.
set -euo pipefail
cd -- "$(dirname -- "$0")"
umask 077
[[ -s private/server.env ]] || { echo 'تنظیمات استقرار پیدا نشد.' >&2; exit 1; }
unset DB_APP DB_ROOT SITE_DOMAIN CLASSIC_SETUP_KEY
mkdir -p private/backups
chmod 700 private/backups
file="private/backups/door-$(date -u +%Y%m%d-%H%M%S)-$$.dump"
tmp=$(mktemp "${file}.XXXXXX")
trap 'rm -f "$tmp"' EXIT
compose=(docker compose --env-file private/server.env -f compose.yaml)
"${compose[@]}" exec -T database pg_dump -U classic_init -d classic_store --no-owner --no-acl --format=custom > "$tmp"
"${compose[@]}" exec -T database pg_restore --list < "$tmp" > /dev/null
mv "$tmp" "$file"
printf 'نسخهٔ پشتیبان آماده است. آن را به فضای امن و رمزگذاری‌شده منتقل کنید: %s\n' "$file"
