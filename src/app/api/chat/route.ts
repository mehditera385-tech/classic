import { and, desc, eq, lt, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { messages, users } from "@/db/schema";
import { check, form, limit, numberId, respond, stringValue, uuid } from "@/lib/server/guard";
import { guestSession, requireAdmin, viewer } from "@/lib/server/identity";
import { processPhoto } from "@/lib/server/photos";

const fields = {
  id: messages.id, byAdmin: messages.byAdmin, text: messages.text, seen: messages.seen,
  createdAt: messages.createdAt, hasImage: sql<boolean>`${messages.photo} is not null`,
};
async function customer(request: Request, posting = false) {
  const params = new URL(request.url).searchParams;
  if (params.has("thread")) {
    await requireAdmin();
    const id = uuid(params.get("thread"));
    const [recipient] = await db.select({id: users.id}).from(users).where(and(eq(users.id, id), ne(users.role, "admin")));
    check(recipient, "گفت‌وگو پیدا نشد.", 404);
    return {id, byAdmin: true};
  }
  let user = await viewer();
  if (!user && posting) {
    await limit(request, "guest", 18, 3600);
    user = await guestSession();
  }
  return {id: user?.id, byAdmin: false};
}
export function GET(request: Request) {
  return respond(request, async () => {
    const {id} = await customer(request);
    if (!id) return {messages: [], more: false};
    const before = new URL(request.url).searchParams.get("before");
    const rows = await db.select(fields).from(messages).where(and(eq(messages.userId, id), before ? lt(messages.id, numberId(before)) : undefined)).orderBy(desc(messages.id)).limit(61);
    return {messages: rows.slice(0, 60).reverse(), more: rows.length > 60};
  });
}
export function POST(request: Request) {
  return respond(request, async () => {
    await limit(request, "chat", 75);
    const data = await form(request);
    const text = stringValue(data.get("text"), 2000, true);
    const file = data.get("photo");
    check(text || file, "یک پیام بنویسید یا عکس انتخاب کنید.");
    const {id, byAdmin} = await customer(request, true);
    check(id, "برای ارسال پیام صفحه را تازه کنید.", 401);
    if (file) await limit(request, "chat-image", 15, 300, byAdmin ? "staff" : id);
    const photo = file ? await processPhoto(file) : null;
    const [message] = await db.insert(messages).values({userId: id, byAdmin, photo, text}).returning(fields);
    return {message};
  });
}
