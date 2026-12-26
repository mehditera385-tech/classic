export const defaults = {
  name: "کلاسیک درب",
  phone: "09377556525",
  secondPhone: "",
  instagram: "Classic_door_org",
  email: "",
  address: "",
  hours: "",
  contactIntro: "برای انتخاب مدل، استعلام قیمت و هماهنگی نصب، با ما تماس بگیرید یا به پشتیبانی پیام بدهید.",
  supportIntro: "سلام، به پشتیبانی کلاسیک درب خوش آمدید. چطور می‌توانیم کمکتان کنیم؟",
  aboutTitle: "درب‌هایی برای آرامش خانه",
  about: "در کلاسیک درب، انتخاب درب ورودی را از شناخت خانهٔ شما شروع می‌کنیم. رنگ کف، نور ورودی و سبک نما روی انتخاب طرح و رنگ درب اثر می‌گذارند. از روکش‌های گرم چوبی و نقش‌های کلاسیک تا خطوط ساده و مدرن، مدل‌ها را کنار هم گذاشته‌ایم تا انتخاب برایتان آسان‌تر شود.\n\nبرای دریافت راهنمایی، تصویر ورودی خانه و اندازهٔ تقریبی چهارچوب را در گفت‌وگو با پشتیبانی بفرستید. در انتخاب مدل، هماهنگی نصب و خدمات پس از فروش کنار شما هستیم.",
  surveyQuestion: "از تجربهٔ خود در کلاسیک درب چقدر راضی هستید؟",
  headline: "درب ضد سرقت",
  subtitle: "امنیت، زیبایی، آرامش",
  description: "با ما، امنیت خانه و خانواده‌تان را تضمین کنید",
  button: "مشاهده مدل‌ها",
  security: "امنیت بالا",
  design: "طراحی مدرن و کلاسیک",
  service: "خدمات پس از فروش",
  warranty: "ضمانت کیفیت",
  showcase: "تنوع بی‌نظیر در طرح و رنگ",
  slogan: "انتخابی مطمئن، خریدی مطمئن",
  logo: "/emblem.svg",
  hero: "/images/entry-wide.webp",
  background: "/images/showroom.jpg",
};

export type Settings = typeof defaults;
export const optionalContactFields: (keyof Settings)[] = ["secondPhone", "instagram", "email", "hours", "address"];
export const instagramError = "نام کاربری یا لینک صفحهٔ اینستاگرام را درست وارد کنید.";

// Store only the username, even when pasting a shared profile link with tracking parameters.
export function instagramHandle(input: string): string | null {
  const raw = digits(input.trim());
  if (!raw) return "";
  const profile = raw.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([a-z0-9._]+)\/?(?:[?#].*)?$/i);
  const name = profile?.[1] ?? raw.replace(/^@/, "");
  if (!/^[a-z0-9._]{1,30}$/i.test(name) || name.startsWith(".") || name.endsWith(".") || name.includes("..")) return null;
  return name;
}

export type Product = {
  name: string;
  code: string;
  style: string;
  color: string;
  description: string;
  image: string;
};

export const initialModels: Product[] = [
  { name: "مدل الیزه", code: "۱۰۱", style: "کلاسیک", color: "سفید طلایی", description: "قاب‌های برجسته و نقش‌های ظریف طلایی روی زمینهٔ سفید صدفی، برای ورودی‌های روشن با چیدمان کلاسیک.", image: "/images/ivory.webp" },
  { name: "مدل آرتان", code: "۱۰۲", style: "مدرن", color: "ذغالی نقره‌ای", description: "ترکیب سطح ذغالی مات با نوارهای افقی و دستگیرهٔ نقره‌ای برای ورودی‌های ساده و مدرن.", image: "/images/line.webp" },
  { name: "مدل رویال", code: "۱۰۳", style: "کلاسیک", color: "گردویی", description: "بافت گرم گردویی با نقش‌های برجسته و یراق به رنگ برنجی، هماهنگ با سنگ و چوب طبیعی.", image: "/images/royal.webp" },
  { name: "مدل اونیکس", code: "۱۰۴", style: "مدرن", color: "مشکی طلایی", description: "خطوط عمودی باریک و دستگیرهٔ بلند طلایی روی زمینهٔ مشکی مات، انتخابی برای ورودی‌های مدرن.", image: "/images/onyx.webp" },
];

export type Store = { settings: Settings; products: Product[]; revision: number };
export type Account = { id: string; role: "admin" | "customer" | "guest"; firstName: string; lastName: string; phone: string | null; username: string | null };
export type MediaFile = { id: string; code: string; createdAt: string };
export type Feedback = { id: number; firstName: string | null; lastName: string | null; rating: number; category: string; question: string; text: string; createdAt: string };
export type ChatMessage = { id: number; byAdmin: boolean; text: string; hasImage: boolean; seen: boolean; createdAt: string };
export type Thread = Account & { latest: string; lastMessage: string; unread: number };
export type Customer = Account & { blocked: boolean; createdAt: string };
export const surveyCategories = ["وب‌سایت", "محصولات", "پشتیبانی", "خدمات پس از فروش"];
export const registrationFields = [
  ["firstName", "نام"], ["lastName", "نام خانوادگی"], ["username", "نام کاربری"],
  ["phone", "شماره تلفن همراه"], ["password", "رمز عبور"], ["confirmation", "تأیید رمز عبور"],
] as const;
export const mismatch = "رمز عبور و تأیید رمز عبور یکسان نیستند.";
export const fileLimit = 5 * 1024 * 1024;
export const imageHint = "عکس با فرمت JPG، PNG یا WebP و حداکثر حجم ۵ مگابایت انتخاب کنید.";
export function digits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));
}
export function persianDigits(value: number | string) {
  return String(value).replace(/[0-9]/g, (n) => "۰۱۲۳۴۵۶۷۸۹"[Number(n)]);
}
export function phoneNumber(s: string) {
  return digits(s).replace(/[\s()\-]/g, "").replace(/^(?:\+98|0098)/, "0");
}
export function phoneText(s: string) {
  return phoneNumber(s).replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");
}
export function formatDate(s: string, withTime = true) {
  return new Intl.DateTimeFormat("fa-IR", {dateStyle: "medium", ...(withTime ? { timeStyle: "short" } : {}), timeZone: "Asia/Tehran"}).format(new Date(s));
}
export function displayName(account: Pick<Account, "firstName" | "lastName" | "id" | "role">) {
  return account.role === "guest" ? `مهمان ${account.id.slice(0, 5)}` : `${account.firstName} ${account.lastName}`.trim();
}
