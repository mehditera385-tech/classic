import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (process.env.CLASSIC_HOSTED === "1") {
      // Ask PostgreSQL to resolve all relations without reading any customer data.
      await db.execute(sql`select 1 from users, storefront, messages, media, sessions, feedback, owner_enrollment, request_counters limit 0`);
    } else {
      await db.execute(sql`select 1`);
    }
    return Response.json({ ok: true }, {headers: {"Cache-Control":"no-store"}});
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
