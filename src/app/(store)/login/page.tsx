import { redirect } from "next/navigation";
import { getStore } from "@/lib/server/content";
import { viewer } from "@/lib/server/identity";
import { defaults } from "@/lib/store";
import { Access } from "@/components/member";

export const metadata = {title: "ورود به حساب کاربری"};
export default async function Login({searchParams}: {searchParams: Promise<{next?: string}>}) {
  const [user, {settings}, query] = await Promise.all([viewer(), getStore(), searchParams]);
  if (user?.role === "customer") redirect("/account");
  return <Access mode="login" destination={query.next} brand={settings.name} photo={settings.hero === defaults.hero ? "/images/entrance.jpg" : settings.hero}/>;
}
