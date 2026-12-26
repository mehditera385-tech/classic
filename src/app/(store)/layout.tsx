import type { CSSProperties, ReactNode } from "react";
import { getStore } from "@/lib/server/content";
import { viewer } from "@/lib/server/identity";
import { Header, Footer, HelpLink } from "@/components/shell";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const {settings} = await getStore();
  return {title: {default: `${settings.name} | ${settings.headline}`, template: `%s | ${settings.name}`}, icons: {icon: settings.logo}};
}

export default async function StoreLayout({children}: {children: ReactNode}) {
  const [{settings}, account] = await Promise.all([getStore(), viewer()]);
  const background = {"--backdrop": `url("${settings.background}")`} as CSSProperties;
  return <div className="site" style={background}>
    <a href="#page" className="skip">رفتن به محتوا</a>
    <Header settings={settings} member={account?.role === "customer" ? account.firstName : ""}/>
    <main id="page">{children}</main>
    <Footer settings={settings}/>
    <HelpLink/>
  </div>;
}
