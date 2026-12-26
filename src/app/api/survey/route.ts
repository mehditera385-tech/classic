import { db } from "@/db";
import { feedback } from "@/db/schema";
import { check, json, limit, respond, stringValue } from "@/lib/server/guard";
import { getStore } from "@/lib/server/content";
import { viewer } from "@/lib/server/identity";
import { surveyCategories } from "@/lib/store";

export function POST(request: Request) {
  return respond(request, async () => {
    await limit(request, "survey", 10, 3600);
    const data = await json(request);
    const rating = Number(data.rating);
    check(Number.isInteger(rating) && rating >= 1 && rating <= 5, "امتیاز خود را از یک تا پنج انتخاب کنید.");
    const category = stringValue(data.category, 48);
    check(surveyCategories.includes(category), "موضوع نظرسنجی را انتخاب کنید.");
    const text = stringValue(data.text, 1600, true);
    const [user, store] = await Promise.all([viewer(), getStore()]);
    await db.insert(feedback).values({rating, category, text, question: store.settings.surveyQuestion, userId: user?.id});
    return {ok: true};
  });
}
