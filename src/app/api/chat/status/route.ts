import { and, count, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { check, json, limit, numberId, respond } from "@/lib/server/guard";
import { viewer } from "@/lib/server/identity";

function incoming(userId: string) {
  return and(eq(messages.userId, userId), eq(messages.byAdmin, true), eq(messages.seen, false));
}
export function GET(request: Request) {
  return respond(request, async () => {
    const me = await viewer();
    if (!me) return {active:false, unread:0};
    const [row] = await db.select({unread:count()}).from(messages).where(incoming(me.id));
    return {active:true, unread:row.unread};
  });
}
export function POST(request: Request) {
  return respond(request, async () => {
    const me = await viewer();
    check(me, "برای مشاهدهٔ گفت‌وگو صفحه را تازه کنید.", 401);
    await limit(request, "read-chat", 80, 60, me.id);
    const data = await json(request);
    await db.update(messages).set({seen:true}).where(and(incoming(me.id),lte(messages.id, numberId(data.id))));
    return {ok:true};
  });
}
