import { redirect } from "next/navigation";
import { viewer } from "@/lib/server/identity";
import { AccountPage } from "@/components/member";

export const metadata = {title: "حساب کاربری", robots: {index:false, follow:false}};
export default async function Profile() {
  const user = await viewer();
  if (user?.role !== "customer") redirect("/login");
  return <AccountPage account={user}/>;
}
