import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { check, numberId, respond, uuid } from "@/lib/server/guard";
import { requireAdmin, viewer } from "@/lib/server/identity";
import { photoResponse } from "@/lib/server/photos";

export function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  return respond(request, async () => {
    const id = numberId((await params).id);
    const paramsUrl = new URL(request.url).searchParams;
    let userId: string | undefined;
    if (paramsUrl.has("thread")) {
      await requireAdmin();
      userId = uuid(paramsUrl.get("thread"));
    } else {
      userId = (await viewer())?.id;
    }
    check(userId, "به این تصویر دسترسی ندارید.", 403);
    const [row] = await db.select({photo: messages.photo}).from(messages).where(and(eq(messages.id, id), eq(messages.userId, userId)));
    check(row?.photo, "عکس در دسترس نیست.", 404);
    return photoResponse(row.photo);
  });
}
