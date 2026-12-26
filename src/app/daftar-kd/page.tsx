import { getStore } from "@/lib/server/content";
import { viewer } from "@/lib/server/identity";
import { ownerStatus } from "@/lib/server/factor";
import { Gate } from "@/components/office/gate";
import { Office } from "@/components/office/office";
import { installedPackage } from "@/workspace";
import "./office.css";

export const dynamic = "force-dynamic";
export const metadata = {title:"مدیریت کلاسیک درب", robots:{index:false, follow:false, nocache:true}};
export default async function Management() {
  const [owner, store, status] = await Promise.all([viewer(true), getStore(), ownerStatus()]);
  if (!owner) return <Gate {...status} installed={installedPackage} brand={store.settings.name} logo={store.settings.logo}/>;
  return <Office initial={store} factorEnabled={status.enabled} username={owner.username || "مدیر"}/>;
}
