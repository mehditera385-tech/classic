import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/vazirmatn";
import "@fontsource-variable/estedad";
import "./globals.css";
import "./forms.css";
import "./information.css";

export const metadata: Metadata = {
  title: "کلاسیک درب",
  description: "مشاهده و انتخاب مدل‌های درب ضد سرقت کلاسیک و مدرن؛ مشاوره، سفارش و پشتیبانی کلاسیک درب.",
  icons: {icon: "/emblem.svg"},
};
export const viewport: Viewport = {themeColor: "#100d0a"};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}
