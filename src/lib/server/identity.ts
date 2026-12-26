import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { and, eq, gt, ne } from "drizzle-orm";
import { db } from "@/db";
import { feedback, messages, sessions, users } from "@/db/schema";
import type { Account } from "@/lib/store";
import { check, digest } from "./guard";

const cookieName = (admin: boolean) => admin ? "kd_office" : "kd_member";
const lifetime = (role: Account["role"]) => role === "admin" ? 2 * 3600 : role === "guest" ? 7 * 86400 : 30 * 86400;
export const publicFields = {
  id: users.id, role: users.role, firstName: users.firstName, lastName: users.lastName,
  username: users.username, phone: users.phone,
};

export function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) => error ? reject(error) : resolve(key));
  });
}
export async function hashPassword(password: string) {
  const salt = randomBytes(24).toString("hex");
  const key = await derive(password, salt);
  return `${salt}.${key.toString("hex")}`;
}
export async function verifyPassword(password: string, hash?: string | null) {
  const [salt, stored] = (hash || "").split(".");
  const supplied = await derive(password, salt || randomBytes(24).toString("hex"));
  return !!stored && timingSafeEqual(supplied, Buffer.from(stored, "hex"));
}
export async function viewer(admin = false): Promise<Account | null> {
  const token = (await cookies()).get(cookieName(admin))?.value;
  if (!token) return null;
  const [account] = await db.select(publicFields).from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(and(
    eq(sessions.digest, digest(token)), gt(sessions.expires, new Date()), eq(users.blocked, false),
    admin ? eq(users.role, "admin") : ne(users.role, "admin"),
  )).limit(1);
  return account || null;
}
export async function requireAdmin() {
  const account = await viewer(true);
  check(account, "نشست مدیریت معتبر نیست. دوباره وارد شوید.", 401);
  return account;
}
export async function hasOwner() {
  const [owner] = await db.select({id: users.id}).from(users).where(eq(users.role, "admin")).limit(1);
  return !!owner;
}
export async function logout(admin: boolean) {
  const jar = await cookies();
  const key = cookieName(admin);
  const old = jar.get(key)?.value;
  if (old) await db.delete(sessions).where(eq(sessions.digest, digest(old)));
  jar.delete(key);
}
export async function startSession(userId: string, role: Account["role"]) {
  const admin = role === "admin";
  const jar = await cookies();
  const key = cookieName(admin);
  const old = jar.get(key)?.value;
  const previous = !admin && old ? await viewer() : null;
  const token = randomBytes(32).toString("base64url");
  const maxAge = lifetime(role);
  const expires = new Date(Date.now() + maxAge * 1000);
  await db.transaction(async tx => {
    if (previous?.role === "guest" && role === "customer") {
      // Only the browser already holding the guest session may claim its conversation.
      await tx.update(messages).set({userId}).where(eq(messages.userId, previous.id));
      await tx.update(feedback).set({userId}).where(eq(feedback.userId, previous.id));
      await tx.delete(users).where(and(eq(users.id, previous.id), eq(users.role, "guest")));
    }
    if (old) await tx.delete(sessions).where(eq(sessions.digest, digest(old)));
    await tx.insert(sessions).values({digest: digest(token), userId, expires});
  });
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0] || "";
  const secure = proto === "https" || !!h.get("origin")?.startsWith("https://") || (process.env.NODE_ENV === "production" && !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(h.get("host") || ""));
  jar.set(key, token, { httpOnly: true, secure, maxAge, sameSite: admin ? "strict" : "lax", path: "/" });
}
export async function guestSession() {
  const [guest] = await db.insert(users).values({role: "guest"}).returning(publicFields);
  await startSession(guest.id, "guest");
  return guest;
}
