import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Benefits, SectionTitle } from "@/components/presentation";
import { getStore } from "@/lib/server/content";
import { defaults } from "@/lib/store";

export const metadata = {title: "درباره ما"};
export default async function About() {
  const {settings} = await getStore();
  return <>
    <div className="inner-page info-page">
      <div className="wrap content-wrap">
        <SectionTitle main title={`درباره ${settings.name}`}/>
        <section className="about-content">
          <div>
            <h2>{settings.aboutTitle}</h2>
            <p>{settings.about}</p>
            <div className="button-row">
              <Link className="gold-btn" href="/products">{settings.button}<ArrowLeft size={18}/></Link>
              <Link className="outline-btn" href="/contact"><MessageCircle size={18}/>تماس با ما</Link>
            </div>
          </div>
          <div className="portrait"><img src={settings.hero === defaults.hero ? "/images/entrance.jpg" : settings.hero} alt={settings.name}/></div>
        </section>
      </div>
    </div>
    <Benefits settings={settings}/>
  </>;
}
