import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { digits } from "@/lib/store";
import { check, digest, stringValue } from "./guard";
import { derive, hashPassword } from "./identity";

type User = typeof users.$inferSelect;
type Change = Partial<Pick<User, "password" | "factorKey" | "factorCounter" | "factorBackup">>;
const off = {factorKey: null, factorBackup: null, factorCounter: -1};

export async function ownerStatus() {
  const [row] = await db.select({enabled: sql<boolean>`${users.factorKey} is not null`}).from(users).where(eq(users.role, "admin")).limit(1);
  return {enrolled: !!row, enabled: !!row?.enabled};
}
export function newAuthenticator(username: string) {
  const key = new Secret({size:20});
  const totp = new TOTP({secret:key, issuer:"کلاسیک درب", label:username, digits:6, period:30});
  return {secret: key.base32, uri: totp.toString()};
}
// The authenticator seed is wrapped with an independent password-derived key.
// It is not recoverable using the login verifier stored in the users table.
async function seal(secret: string, password: string, id: string) {
  const salt = randomBytes(24).toString("hex");
  const key = (await derive(password, `authenticator:${salt}`)).subarray(0, 32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(id));
  const body = Buffer.concat([cipher.update(secret, "utf8"),cipher.final()]);
  return [salt,iv.toString("hex"),body.toString("hex"),cipher.getAuthTag().toString("hex")].join(":");
}
async function open(user: User, password: string) {
  check(user.factorKey, "ورود دومرحله‌ای فعال نیست.");
  const [salt,iv,body,tag] = user.factorKey.split(":");
  const key = (await derive(password, `authenticator:${salt}`)).subarray(0, 32);
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "hex"));
  decipher.setAAD(Buffer.from(user.id));
  decipher.setAuthTag(Buffer.from(tag, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(body, "hex")),decipher.final()]).toString("utf8");
}
function codeStep(secret:string, input:unknown, last:number) {
  const token = digits(stringValue(input, 48)).replace(/\s/g, "");
  check(/^\d{6}$/.test(token), "کد شش‌رقمی برنامهٔ رمزساز صحیح نیست.", 401);
  const otp = new TOTP({secret, digits:6, period:30});
  const timestamp = Date.now();
  const delta = otp.validate({token, timestamp, window:1});
  check(delta !== null, "کد رمزساز نادرست است یا مهلت آن تمام شده است.", 401);
  const step = otp.counter({timestamp}) + delta;
  check(step > last, "این کد قبلاً استفاده شده است. منتظر کد بعدی رمزساز بمانید.", 401);
  return step;
}
async function change(user: User, values: Change, revoke = true) {
  check(user.password, "رمز حساب در دسترس نیست.");
  // Compare-and-set the last used counter as well as the credential version.
  const condition = and(eq(users.id,user.id), eq(users.password,user.password), eq(users.factorCounter,user.factorCounter),
    user.factorKey ? eq(users.factorKey,user.factorKey) : isNull(users.factorKey));
  await db.transaction(async tx => {
    const [updated] = await tx.update(users).set(values).where(condition).returning({id:users.id});
    check(updated, "مشخصات امنیتی تغییر کرده است. دوباره وارد شوید.", 409);
    if (revoke) await tx.delete(sessions).where(eq(sessions.userId,user.id));
  });
}
export async function enableFactor(user: User, password: string, input: unknown, code: unknown) {
  check(user.role === "admin" && !user.factorKey, "ورود دومرحله‌ای قبلاً فعال شده است.");
  const secret = stringValue(input,32);
  check(/^[A-Z2-7]{32}$/.test(secret), "کلید رمزساز معتبر نیست.");
  const factorCounter = codeStep(secret,code,-1);
  const factorKey = await seal(secret,password,user.id);
  const backup = randomBytes(24).toString("base64url");
  await change(user, {factorKey, factorCounter, factorBackup:digest(backup)});
  return backup;
}
export async function approveFactor(user: User, password: string, input: unknown, disable = false) {
  check(user.role === "admin" && user.factorKey, "ورود دومرحله‌ای فعال نیست.");
  const code = stringValue(input,48);
  if (user.factorBackup && timingSafeEqual(Buffer.from(digest(code)),Buffer.from(user.factorBackup))) {
    await change(user,off);
    return;
  }
  const secret = await open(user,password);
  const factorCounter = codeStep(secret,code,user.factorCounter);
  await change(user,disable ? off : {factorCounter},disable);
}
export async function changePassword(user: User, current: string, next: string, code: unknown) {
  const patch: Change = {};
  if (user.factorKey) {
    const secret = await open(user,current);
    patch.factorCounter = codeStep(secret,code,user.factorCounter);
    patch.factorKey = await seal(secret,next,user.id);
  }
  patch.password = await hashPassword(next);
  await change(user,patch);
}
