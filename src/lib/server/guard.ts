import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { attempts, sessions } from "@/db/schema";
import { fileLimit } from "@/lib/store";

export class RequestError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}
export function check(valid: unknown, message: string, status?: number): asserts valid {
  if (!valid) throw new RequestError(message, status);
}
export const digest = (s: string) => createHash("sha256").update(s).digest("hex");

export async function respond(request: Request, run: () => Promise<object>) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    if (request.method !== "GET") {
      const site = request.headers.get("sec-fetch-site");
      const origin = request.headers.get("origin");
      const host = request.headers.get("x-forwarded-host")?.split(",")[0].trim() || request.headers.get("host");
      const local = site ? site === "same-origin" : !origin || (origin !== "null" && URL.canParse(origin) && new URL(origin).host === host);
      check(request.headers.get("x-classic-request") === "1" && local, "این درخواست مجاز نیست. صفحه را دوباره باز کنید.", 403);
    }
    const response = await run();
    return response instanceof Response ? response : Response.json(response, { headers });
  } catch (e) {
    if (e instanceof RequestError) return Response.json({error: e.message}, {status: e.status, headers});
    if ((e as {cause?: {code?: string}})?.cause?.code === "23505") {
      return Response.json({error: "اطلاعات تکراری است. مقدار دیگری انتخاب کنید."}, {status: 409, headers});
    }
    console.error("خطا در پردازش درخواست", request.method, new URL(request.url).pathname, (e as Error)?.name);
    return Response.json({error: "درخواست انجام نشد. لطفاً دوباره تلاش کنید."}, {status: 500, headers});
  }
}

// Increment atomically in PostgreSQL so limits work across server processes.
export async function limit(request: Request, action: string, max: number, seconds = 60, identity?: string) {
  const address = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = digest(action + ":" + (identity || address));
  const expires = new Date(Date.now() + seconds * 1000);
  const [bucket] = await db.insert(attempts).values({key, count: 1, expires}).onConflictDoUpdate({
    target: attempts.key,
    set: {
      count: sql`case when ${attempts.expires} < now() then 1 else ${attempts.count} + 1 end`,
      expires: sql`case when ${attempts.expires} < now() then excluded.expires else ${attempts.expires} end`,
    },
  }).returning({ count: attempts.count });
  check(bucket.count <= max, "تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.", 429);
  if (Math.random() < 0.025) {
    const now = new Date();
    await Promise.all([db.delete(attempts).where(lt(attempts.expires, now)), db.delete(sessions).where(lt(sessions.expires, now))]);
  }
}

async function boundedBody(request: Request, max: number) {
  const reader = request.body?.getReader();
  const error = "حجم اطلاعات ارسالی بیش از حد مجاز است.";
  check(reader, "درخواست خالی است.");
  check(Number(request.headers.get("content-length")) <= max, error, 413);
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await reader.cancel();
      throw new RequestError(error, 413);
    }
    chunks.push(value);
  }
  return new Response(Buffer.concat(chunks), {headers: {"content-type": request.headers.get("content-type") || ""}});
}
export function record(input: unknown): Record<string, unknown> {
  check(input && typeof input === "object" && !Array.isArray(input), "ساختار اطلاعات معتبر نیست.");
  return input as Record<string, unknown>;
}
export async function json(request: Request, max = 16384) {
  check(request.headers.get("content-type")?.startsWith("application/json"), "نوع درخواست معتبر نیست.");
  const input = await boundedBody(request, max);
  return record(await input.json().catch(() => null));
}
export async function form(request: Request) {
  check(request.headers.get("content-type")?.startsWith("multipart/form-data;"), "نوع درخواست معتبر نیست.");
  const input = await boundedBody(request, fileLimit + 32 * 1024);
  try { return await input.formData(); } catch { throw new RequestError("ارسال فایل انجام نشد."); }
}
export function stringValue(value: unknown, max: number, optional = false) {
  const result = typeof value === "string" ? value.trim() : "";
  check(optional || result, "لطفاً همهٔ قسمت‌های ضروری را کامل کنید.");
  check(result.length <= max && !result.includes("\0"), "متن واردشده معتبر نیست یا بیش از حد طولانی است.");
  return result;
}
export function uuid(value: unknown) {
  check(typeof value === "string" && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value), "شناسه معتبر نیست.");
  return value;
}
export function numberId(value: unknown) {
  const num = Number(value);
  check(Number.isInteger(num) && num > 0 && num < 2147483648, "شناسه معتبر نیست.");
  return num;
}
