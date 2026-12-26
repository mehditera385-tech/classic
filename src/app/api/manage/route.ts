import { and, desc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, sessions, feedback, messages, media, storefront } from "@/db/schema";
import { publicFields, requireAdmin } from "@/lib/server/identity";
import { check, form, json, limit, numberId, respond, stringValue, uuid } from "@/lib/server/guard";
import { mediaReferences, publish } from "@/lib/server/content";
import { processPhoto } from "@/lib/server/photos";

const mediaFields = {id: media.id, code: media.code, createdAt: media.createdAt};
export function GET(request: Request) {
  return respond(request, async () => {
    await requireAdmin();
    const view = new URL(request.url).searchParams.get("view");
    if (view === "threads") {
      const items = await db.selectDistinctOn([messages.userId], {
        ...publicFields, latest: messages.createdAt, lastMessage: messages.text,
        unread: sql<number>`count(*) filter (where not ${messages.seen} and not ${messages.byAdmin}) over (partition by ${messages.userId})`.mapWith(Number),
      }).from(messages).innerJoin(users, eq(users.id, messages.userId)).orderBy(messages.userId, desc(messages.id));
      return items.sort((a, b) => b.latest.getTime() - a.latest.getTime());
    }
    if (view === "feedback") {
      return db.select({id: feedback.id, firstName: users.firstName, lastName: users.lastName, rating: feedback.rating, category: feedback.category, question: feedback.question, text: feedback.text, createdAt: feedback.createdAt}).from(feedback).leftJoin(users, eq(users.id, feedback.userId)).orderBy(desc(feedback.id));
    }
    if (view === "customers") {
      return db.select({...publicFields, blocked: users.blocked, createdAt: users.createdAt}).from(users).where(eq(users.role, "customer")).orderBy(desc(users.createdAt));
    }
    if (view === "media") {
      return db.select(mediaFields).from(media).orderBy(desc(media.createdAt));
    }
    return {ok: true};
  });
}
export function POST(request: Request) {
  return respond(request, async () => {
    const admin = await requireAdmin();
    await limit(request, "manage", 120, 60, admin.id);
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      await limit(request, "site-images", 45, 300, admin.id);
      const input = await form(request);
      const code = stringValue(input.get("code"), 80);
      const photo = await processPhoto(input.get("photo"), 2300);
      const [saved] = await db.insert(media).values({code, photo}).onConflictDoNothing().returning(mediaFields);
      check(saved, "این کد فایل قبلاً ثبت شده است. کد دیگری انتخاب کنید.");
      return saved;
    }
    const data = await json(request, 420 * 1024);
    switch (data.action) {
      case "publish":
        return publish(data);
      case "delete-feedback":
        await db.delete(feedback).where(eq(feedback.id, numberId(data.id)));
        break;
      case "delete-message":
        await db.delete(messages).where(and(eq(messages.userId, uuid(data.thread)), eq(messages.id, numberId(data.id))));
        break;
      case "delete-chat":
        await db.delete(messages).where(eq(messages.userId, uuid(data.thread)));
        break;
      case "seen":
        await db.update(messages).set({seen: true}).where(and(eq(messages.userId, uuid(data.thread)), eq(messages.byAdmin, false), eq(messages.seen, false), lte(messages.id, numberId(data.id))));
        break;
      case "block": {
        const id = uuid(data.id);
        const blocked = data.blocked;
        check(typeof blocked === "boolean", "وضعیت حساب معتبر نیست.");
        await db.transaction(async tx => {
          const [changed] = await tx.update(users).set({blocked}).where(and(eq(users.id, id), eq(users.role, "customer"))).returning({id: users.id});
          check(changed, "این کاربر پیدا نشد.");
          if (blocked) await tx.delete(sessions).where(eq(sessions.userId, id));
        });
        break;
      }
      case "rename-media": {
        const [changed] = await db.update(media).set({code: stringValue(data.code, 80)}).where(eq(media.id, uuid(data.id))).returning({id: media.id});
        check(changed, "تصویر پیدا نشد.");
        break;
      }
      case "delete-media": {
        const id = uuid(data.id);
        await db.transaction(async tx => {
          const [site] = await tx.select().from(storefront).where(eq(storefront.id, 1)).for("update");
          check(!site || !mediaReferences(site.settings, site.products).includes(`/api/media/${id}`), "این عکس در سایت استفاده شده است. ابتدا آن را جایگزین کنید و تغییرات را ذخیره کنید.");
          await tx.delete(media).where(eq(media.id, id));
        });
        break;
      }
      default:
        check(false, "درخواست مدیریت معتبر نیست.");
    }
    return {ok: true};
  });
}
