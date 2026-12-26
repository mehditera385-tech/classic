import { cache } from "react";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { media, storefront } from "@/db/schema";
import { defaults, digits, initialModels, instagramError, instagramHandle, optionalContactFields, phoneNumber, type Product, type Settings, type Store } from "@/lib/store";
import { check, record, stringValue, uuid } from "./guard";

export const getStore = cache(async (): Promise<Store> => {
  const [row] = await db.select().from(storefront).where(eq(storefront.id, 1));
  return { settings: {...defaults, ...row?.settings}, products: row?.products ?? initialModels, revision: row?.revision ?? 0 };
});

const publicImages = new Set([defaults.hero, defaults.background, defaults.logo, ...initialModels.map(p => p.image), "/images/entrance.jpg"]);

const maxLengths: Partial<Record<keyof Settings, number>> = {
  name: 24, phone: 24, secondPhone: 24, headline: 48, button: 30, subtitle: 70, description: 200,
  about: 6000, contactIntro: 1200, supportIntro: 600, address: 400, surveyQuestion: 260, showcase: 80,
  security: 42, design: 42, service: 42, warranty: 42,
};
export function mediaReferences(settings: Settings, products: Product[]) {
  return [settings.logo, settings.hero, settings.background, ...products.map(p => p.image)];
}
export async function publish(data: Record<string, unknown>) {
  const draft = record(data.settings);
  if (draft.instagram === undefined) draft.instagram = (await getStore()).settings.instagram;
  const settings = {...defaults};
  for (const key of Object.keys(settings) as (keyof Settings)[]) {
    settings[key] = stringValue(draft[key], maxLengths[key] || 180, optionalContactFields.includes(key));
  }
  const instagram = instagramHandle(settings.instagram);
  check(instagram !== null, instagramError);
  settings.instagram = instagram;
  for (const key of ["phone", "secondPhone"] as const) {
    if (settings[key]) {
      settings[key] = phoneNumber(settings[key]);
      check(/^0\d{9,10}$/.test(settings[key]), "شمارهٔ تماس را با صفر و کد شهر یا پیش‌شمارهٔ همراه بنویسید.");
    }
  }
  check(!settings.email || /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(settings.email), "نشانی رایانامه معتبر نیست.");
  check(Array.isArray(data.products) && data.products.length <= 100, "فهرست محصولات معتبر نیست یا بیش از ۱۰۰ مدل دارد.");
  const codes = new Set<string>();
  const products = data.products.map(value => {
    const p = record(value);
    const code = stringValue(p.code, 40);
    const normalized = digits(code).toLowerCase();
    check(!codes.has(normalized), "کد هر مدل باید یکتا باشد.");
    codes.add(normalized);
    return { name: stringValue(p.name, 75), code, color: stringValue(p.color, 60), style: stringValue(p.style, 36), description: stringValue(p.description, 1400), image: stringValue(p.image, 100) };
  });
  const ids = new Set<string>();
  for (const url of mediaReferences(settings, products)) {
    if (publicImages.has(url)) continue;
    check(url.startsWith("/api/media/"), "عکس را از کتابخانهٔ سایت انتخاب کنید.");
    ids.add(uuid(url.slice(11)));
  }
  const old = data.revision;
  check(typeof old === "number" && Number.isSafeInteger(old) && old >= 0, "شمارهٔ نسخهٔ سایت معتبر نیست.");
  const update = {settings, products, revision: old + 1};
  await db.transaction(async tx => {
    // An optimistic version prevents an older browser tab undoing newer edits.
    const saved = old === 0
      ? await tx.insert(storefront).values({id: 1, ...update}).onConflictDoNothing().returning({id: storefront.id})
      : await tx.update(storefront).set(update).where(and(eq(storefront.id, 1), eq(storefront.revision, old))).returning({id: storefront.id});
    check(saved.length, "سایت در پنجرهٔ دیگری تغییر کرده است. پیش از ویرایش، صفحه را تازه کنید.", 409);
    if (ids.size) {
      const photos = await tx.select({id: media.id}).from(media).where(inArray(media.id, Array.from(ids))).for("share");
      check(photos.length === ids.size, "یکی از عکس‌های انتخابی دیگر در کتابخانه نیست.");
    }
  });
  return update;
}
