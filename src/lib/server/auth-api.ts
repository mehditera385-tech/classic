import { and, eq, gt, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { users, enrollment } from "@/db/schema";
import { digits, mismatch, phoneNumber } from "@/lib/store";
import { check, digest, json, limit, respond, stringValue } from "./guard";
import { hashPassword, hasOwner, logout, startSession, verifyPassword, viewer } from "./identity";
import { approveFactor, changePassword, enableFactor, newAuthenticator } from "./factor";

function normalize(input: string) {
  return digits(input.normalize("NFKC")).replace(/ي/g, "ی").replace(/ك/g, "ک").toLowerCase();
}
function usernameField(value: unknown) {
  const username = normalize(stringValue(value, 36));
  check(/^[\p{L}0-9_\-.\u200c]{3,36}$/u.test(username) && /\p{L}/u.test(username), "نام کاربری باید ۳ تا ۳۶ نویسه، بدون فاصله و دارای حداقل یک حرف باشد.");
  return username;
}
function profile(data: Record<string, unknown>) {
  const firstName = stringValue(data.firstName, 50);
  const lastName = stringValue(data.lastName, 65);
  check([firstName, lastName].every(n => /^[\p{L}\p{M}\u200c .'\-]+$/u.test(n) && /\p{L}/u.test(n)), "نام و نام خانوادگی را درست وارد کنید.");
  const username = usernameField(data.username);
  const phone = phoneNumber(stringValue(data.phone, 22));
  check(/^09\d{9}$/.test(phone), "شماره تلفن همراه را با ۰۹ و به‌صورت ۱۱ رقمی وارد کنید.");
  return {firstName, lastName, username, phone};
}
function freshPassword(data: Record<string, unknown>, staff: boolean) {
  const pass = data.password;
  check(typeof pass === "string" && pass.length > 0, "رمز عبور را وارد کنید.");
  check(pass === data.confirmation, mismatch);
  check(pass.length <= 128 && pass.trim().length >= (staff ? 12 : 8), staff ? "رمز مدیر باید بین ۱۲ و ۱۲۸ نویسه باشد." : "رمز عبور باید بین ۸ و ۱۲۸ نویسه باشد.");
  return pass;
}
export function authenticate(request: Request, staff: boolean) {
  return respond(request, async () => {
    const data = await json(request);
    const role = staff ? "admin" : "customer";
    if (data.action === "logout") {
      await logout(staff);
      return {ok: true};
    }
    if (data.action === "register" && !staff) {
      await limit(request, "register", 12, 900);
      const raw = freshPassword(data, false);
      const details = profile(data);
      const password = await hashPassword(raw);
      const [account] = await db.insert(users).values({ ...details, password, role: "customer" }).onConflictDoNothing().returning({id: users.id});
      check(account, "این نام کاربری یا شماره تلفن قبلاً ثبت شده است.", 409);
      await startSession(account.id, "customer");
      return {ok: true};
    }
    if (data.action === "activate" && staff) {
      await limit(request, "activate", 8, 900);
      const raw = freshPassword(data, true);
      const username = usernameField(data.username);
      const key = stringValue(data.key, 128);
      check(!await hasOwner(), "حساب مدیریت قبلاً فعال شده است.", 409);
      const id = await db.transaction(async tx => {
        const [invite] = await tx.delete(enrollment).where(and(eq(enrollment.id, 1), eq(enrollment.digest, digest(key)), gt(enrollment.expires, new Date()))).returning({id: enrollment.id});
        check(invite, "کلید راه‌اندازی معتبر نیست یا مهلت آن تمام شده است.", 403);
        const password = await hashPassword(raw);
        const [account] = await tx.insert(users).values({role: "admin", firstName: "مدیر", username, password}).returning({id: users.id});
        return account.id;
      });
      await startSession(id, "admin");
      return {ok: true};
    }
    if (data.action === "login") {
      const input = normalize(stringValue(data.identifier, 60));
      const phone = phoneNumber(input);
      const byPhone = !staff && /^09\d{9}$/.test(phone);
      check(typeof data.password === "string" && data.password.length > 0 && data.password.length <= 128, "رمز عبور را وارد کنید.");
      await limit(request, `login-${role}`, staff ? 12 : 40, 600);
      await limit(request, `login-id-${role}`, 10, 600, byPhone ? phone : input);
      const [account] = await db.select().from(users).where(and(eq(users.role, role), byPhone ? eq(users.phone, phone) : eq(users.username, input))).limit(1);
      const valid = await verifyPassword(data.password, account?.password);
      check(valid && account && !account.blocked, staff ? "نام کاربری یا رمز مدیریت صحیح نیست." : "نام کاربری، شماره تلفن یا رمز عبور صحیح نیست.", 401);
      if (staff && account.factorKey) await approveFactor(account, data.password, data.token);
      await startSession(account.id, role);
      return {ok: true};
    }
    const me = await viewer(staff);
    check(me && me.role === role, "برای ادامه دوباره وارد شوید.", 401);
    await limit(request, "change", 10, 600, me.id);
    if (staff && data.action === "prepare-factor") return newAuthenticator(me.username || "مدیر");
    const current = data.currentPassword;
    check(typeof current === "string" && current.length <= 128 && current, "رمز عبور فعلی را وارد کنید.");
    const [user] = await db.select().from(users).where(eq(users.id, me.id));
    check(await verifyPassword(current, user?.password), "رمز عبور فعلی صحیح نیست.", 403);
    if (data.action === "profile" && !staff) {
      const info = profile(data);
      const [found] = await db.select({id: users.id}).from(users).where(and(ne(users.id,me.id),eq(users.role,"customer"),or(eq(users.username,info.username),eq(users.phone,info.phone))));
      check(!found, "این نام کاربری یا شماره تلفن قبلاً ثبت شده است.");
      await db.update(users).set(info).where(eq(users.id, me.id));
      return {ok: true};
    }
    let backup: string | undefined;
    if (staff && data.action === "enable-factor") backup = await enableFactor(user,current,data.secret,data.token);
    else if (staff && data.action === "disable-factor") await approveFactor(user,current,data.token,true);
    else {
      check(data.action === "password", "درخواست قابل انجام نیست.");
      await changePassword(user, current, freshPassword(data,staff), data.token);
    }
    await startSession(me.id, me.role);
    return {ok: true, backup};
  });
}
