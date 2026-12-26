import { createHash, randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "@/db";
import { enrollment, users } from "@/db/schema";

const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const fortnight = 14 * 86400000;
const activationName = 'owner-key.txt';

export class SetupError extends Error {}

// These are public one-way verification data, not an administrator password.
async function bundledVerifier(base: string) {
  let value = process.env.CLASSIC_OWNER_VERIFIER?.trim();
  if (!value) {
    try {
      value = (await readFile(join(base, 'owner.sha256'), 'utf8')).trim();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }
  if (!/^[a-f0-9]{64}$/.test(value)) throw new SetupError('فایل تطبیق کلید مدیر ناقص است؛ آن را از همان بستهٔ اصلی برگردانید.');
  return value;
}

async function writeKey(directory: string, value: string) {
  const temp = join(directory, `.${randomBytes(10).toString('hex')}.tmp`);
  try {
    await mkdir(directory, {recursive: true, mode: 0o700});
    await chmod(directory, 0o700);
    await writeFile(temp, value + '\n', {encoding: 'utf8', mode: 0o600, flag: 'wx'});
    await rename(temp, join(directory, activationName));
  } catch {
    await unlink(temp).catch(() => undefined);
    throw new SetupError('پوشهٔ private باید بیرون از ریشهٔ عمومی و برای کاربر برنامه قابل نوشتن باشد. برای محیط فقط خواندنی، CLASSIC_SETUP_KEY را در تنظیمات خصوصی هاست تعیین کنید.');
  }
}

// The host launcher runs before the HTTP listener. A single transaction lock
// keeps concurrent Passenger workers from racing on migrations or enrollment.
export async function initialize(base: string, renew = false, migrationsFolder = join(base,'migrations')) {
  const folder = join(base, 'private');
  const file = join(folder, activationName);
  const supplied = process.env.CLASSIC_SETUP_KEY?.trim();
  let issued = false;
  let registered = false;
  try {
    await db.transaction(async tx => {
      await tx.execute(sql`select pg_advisory_xact_lock(189031424, 12213)`);
      const [version] = (await tx.execute<{ver: number}>(sql`select current_setting('server_version_num')::int as ver`)).rows;
      if (version.ver < 140000) throw new SetupError('این بسته به PostgreSQL نسخهٔ ۱۴ یا جدیدتر نیاز دارد.');
      await tx.execute(sql`set local search_path = public`);
      // Drizzle opens its own connection/transaction for schema migrations. Keep
      // the outer transaction lock until the owner invitation has also committed.
      await migrate(db, {migrationsFolder, migrationsSchema:'public', migrationsTable:'__classic_migrations'});
      const [owner] = await tx.select({id:users.id}).from(users).where(eq(users.role,'admin')).limit(1);
      if (owner) {
        registered = true;
        if (renew) throw new SetupError('مدیر قبلاً ثبت شده است. امکان صدور کلید دوم وجود ندارد.');
        return;
      }
      const [current] = await tx.select().from(enrollment).where(eq(enrollment.id,1));
      const active = !!current && current.expires.getTime() > Date.now();
      if (supplied && (supplied.length < 32 || supplied.length > 128)) {
        throw new SetupError('طول کلید اختصاصی راه‌اندازی باید ۳۲ تا ۱۲۸ نویسه باشد.');
      }
      const verifier = !supplied && !renew ? await bundledVerifier(base) : null;
      if (active && !renew) {
        if (supplied && digest(supplied) !== current.digest) throw new SetupError('کلید فعال با مقدار تنظیم‌شده همخوان نیست. پیش از تعویض کلید، راهنما را بررسی کنید.');
        // On a restart never replace a valid invitation, even if a different
        // worker or a newly deployed directory cannot see the private file.
        if (!supplied && current.digest !== verifier) {
          const local = await readFile(file,'utf8').catch(() => '');
          if (digest(local.trim()) !== current.digest) console.warn('کلید قبلی معتبر است. برای صدور کلید جایگزین از راهنمای مدیریت استفاده کنید.');
        }
        return;
      }
      if (current && supplied && current.digest === digest(supplied)) {
        if (renew) throw new SetupError('برای تمدید، مقدار جدید و تصادفی CLASSIC_SETUP_KEY را تعیین کنید.');
        console.warn('کلید تنظیم‌شده منقضی شده است؛ مقدار جدید تعیین و برنامه را دوباره اجرا کنید.');
        return;
      }
      // A personalized ZIP carries a verifier only, never the receipt itself.
      // Only import it into a fresh database. Do not re-enable an expired or
      // replaced key, or change an existing installation on a redeploy.
      if (!current && verifier) {
        await tx.insert(enrollment).values({id:1,digest:verifier,expires:new Date(Date.now()+fortnight)});
        console.log('فعال‌سازی با برگهٔ خصوصی ADMIN-KEY.txt همراه همین بسته انجام می‌شود.');
        return;
      }
      if (current && verifier) {
        console.warn('کلید اولیه منقضی شده است. برای صدور کلید تازه از راهنمای مدیریت استفاده کنید.');
        return;
      }
      const token = supplied || randomBytes(32).toString('base64url');
      const values = {digest:digest(token),expires:new Date(Date.now()+fortnight)};
      if (!supplied) await writeKey(folder,token);
      await tx.insert(enrollment).values({id:1, ...values}).onConflictDoUpdate({target:enrollment.id,set:values});
      issued = true;
    });
    if (registered && !supplied) await unlink(file).catch(()=>undefined);
    if (issued) console.log(supplied ? 'کلید اختصاصی مدیریت فعال شد.' : 'کلید یک‌بارمصرف در private/owner-key.txt قرار گرفت.');
    console.log('پایگاه دادهٔ کلاسیک درب آماده است.');
  } finally {
    await pool.end();
  }
}

// Used only by the short-lived VPS database provisioner. The public HTTP
// container is not given the cluster owner password or role-management rights.
export async function provision() {
  try {
    const password = process.env.NEW_SITE_DB_PASSWORD || '';
    if (!/^[0-9a-f]{64}$/.test(password)) throw new SetupError('تنظیم خصوصی پایگاه دادهٔ سرور نامعتبر است.');
    await db.transaction(async tx => {
      await tx.execute(sql`select pg_advisory_xact_lock(189031424, 12213)`);
      const found = await tx.execute(sql`select 1 from pg_catalog.pg_roles where rolname = 'classic_site'`);
      if (!found.rows.length) {
        const [command] = (await tx.execute<{statement:string}>(sql`select pg_catalog.format('CREATE ROLE classic_site LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD %L', ${password}::text) as statement`)).rows;
        await tx.execute(sql.raw(command.statement));
      }
      await tx.execute(sql`revoke create on schema public from public`);
      await tx.execute(sql`grant usage, create on schema public to classic_site`);
      await tx.execute(sql`grant connect, create on database classic_store to classic_site`);
    });
  } finally {
    await pool.end();
  }
}
