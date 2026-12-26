import { Catalog } from "@/components/catalog";
import { SectionTitle } from "@/components/presentation";
import { getStore } from "@/lib/server/content";

export const metadata = {title: "محصولات"};
export default async function Products() {
  const {settings, products} = await getStore();
  return <div className="inner-page catalog-page">
    <div className="wrap content-wrap"><SectionTitle title="مدل‌های درب ضد سرقت" main/><Catalog settings={settings} products={products}/></div>
  </div>;
}
