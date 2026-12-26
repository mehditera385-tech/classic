// Local-only fixtures. No HTTP, database, storage, login secrets or real accounts.
import { defaults, initialModels, digits, fileLimit, imageHint } from "@/lib/store";

export class ApiError extends Error {}
export const errorText = error => error instanceof ApiError ? error.message : "این کار در پیش‌نمایش انجام نشد.";
export function check(ok, text) { if (!ok) throw new ApiError(text); }
export const now = (minutes = 0) => new Date(Date.now() - minutes * 60000).toISOString();
export const assets = new Map(Object.entries(JSON.parse(document.querySelector('#photos').textContent)));
export function picture(src) {
  return assets.get(src?.split('?')[0]) || (src?.startsWith('blob:') ? src : undefined);
}
export function localPhoto(file) {
  check(file?.size > 0 && file.size <= fileLimit && ['image/png','image/webp','image/jpeg'].includes(file.type), imageHint);
  return URL.createObjectURL(file);
}
const sample = {id:'one', role:'customer', firstName:'سارا', lastName:'احمدی', username:'sara.demo', phone:'0912•••2084'};
export const session = {member:null, profile:sample, store:{settings:{...defaults}, products:initialModels, revision:0}};
export const viewer = () => session.member;
export const getStore = () => session.store;
export const chats = new Map();
let serial = 0;
export function say(id, byAdmin, text, age, image, seen = true) {
  const message = {id:++serial, byAdmin, text, createdAt: now(age), hasImage:!!image, seen};
  if (image) assets.set('/api/chat/photo/' + message.id, image);
  const list = chats.get(id) || [];
  list.push(message);
  chats.set(id, list);
  return message;
}
say('one', false, 'سلام، برای ورودی ساختمان با سنگ روشن چه مدلی پیشنهاد می‌کنید؟', 24);
say('one', true, 'سلام، مدل اونیکس با خطوط طلایی کنار سنگ روشن جلوهٔ خوبی دارد.', 19, assets.get('/images/onyx.webp'));
say('one', false, 'ممنونم. برای استعلام قیمت، چه اندازه‌هایی را بفرستم؟', 9);
let manage;
export function useDemoDesk(handler) { manage = handler; }
export async function request(path, input) {
  const [key, pair] = path.split('?');
  const params = new URLSearchParams(pair);
  const thread = params.get('thread') || 'one';
  const messages = chats.get(thread) || [];
  if (key === '/api/chat/status') {
    if (input) for (const m of messages) if (m.byAdmin && m.id <= input.id) m.seen = true;
    return {active:false, unread:messages.filter(m => !m.seen && m.byAdmin).length};
  }
  if (key === '/api/chat') {
    if (!input) return {messages:messages.map(m => ({...m})), more:false};
    const file = input.get('photo');
    const message = say(thread, params.has('thread'), input.get('text'), 0, file ? localPhoto(file) : null, false);
    return {message};
  }
  if (key === '/api/survey') return {ok:true};
  if (manage && key === '/api/manage') return manage(params.get('view'), input);
  throw new ApiError('این بخش فقط در سایت اصلی فعال است.');
}
export function validCode(code) { return digits(String(code || '').trim()).toLowerCase(); }
