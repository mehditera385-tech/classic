import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, pool } from "@/db";
import { enrollment, users } from "@/db/schema";

// Run from the server console only. Reissuing an invitation revokes the previous one.
async function issue() {
  const [owner] = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
  if (owner) throw new Error("حساب مدیر فعال است و امکان صدور کلید جدید وجود ندارد.");
  const token = randomBytes(24).toString("base64url");
  const digest = createHash("sha256").update(token).digest("hex");
  const expires = new Date(Date.now() + 14 * 86400 * 1000);
  await db.insert(enrollment).values({id: 1, digest, expires}).onConflictDoUpdate({target: enrollment.id, set: {digest, expires}});
  console.log("کلید یک‌بارمصرف راه‌اندازی مدیریت، با اعتبار ۱۴ روز:", token);
}
issue().finally(() => pool.end());
