import { eq } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { check, respond, uuid } from "@/lib/server/guard";
import { photoResponse } from "@/lib/server/photos";

export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  return respond(request, async () => {
    const id = uuid((await params).id);
    const [row] = await db.select({photo: media.photo}).from(media).where(eq(media.id, id));
    check(row, "عکس پیدا نشد.", 404);
    return photoResponse(row.photo, true);
  });
}
