import sharp from "sharp";
import { fileLimit, imageHint } from "@/lib/store";
import { check, RequestError } from "./guard";

export async function processPhoto(value: FormDataEntryValue | null, max = 1600) {
  check(value instanceof File && value.size > 0 && value.size <= fileLimit, imageHint);
  const input = Buffer.from(await value.arrayBuffer());
  const jpg = value.type === "image/jpeg" && input.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
  const png = value.type === "image/png" && input.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const webp = value.type === "image/webp" && input.toString("ascii", 0, 4) === "RIFF" && input.toString("ascii", 8, 12) === "WEBP";
  check(jpg || png || webp, imageHint);
  try {
    // Decode and re-encode, dropping client metadata, filenames and unrelated payloads.
    const photo = sharp(input, {failOn: "warning", limitInputPixels: 25000000});
    const info = await photo.metadata();
    check(!info.pages || info.pages === 1, imageHint);
    return await photo.rotate().resize(max, max, {fit: "inside", withoutEnlargement: true}).webp({quality: 88}).toBuffer();
  } catch {
    throw new RequestError("عکس خوانده نشد. یک عکس ثابت و سالم با وضوح حداکثر ۲۵ مگاپیکسل انتخاب کنید.");
  }
}
export function photoResponse(photo: Buffer, isPublic = false) {
  return new Response(new Uint8Array(photo), {headers: {
    "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin",
    "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store",
  }});
}
