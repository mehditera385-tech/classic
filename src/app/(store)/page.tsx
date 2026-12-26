import { ArrowLeft } from "lucide-react";
import { Catalog } from "@/components/catalog";
import { Benefits, Ornament, Ribbon, SectionTitle } from "@/components/presentation";
import { getStore } from "@/lib/server/content";
import { defaults } from "@/lib/store";

export default async function Home() {
  const {settings, products} = await getStore();
  return <>
    <section className="hero" aria-labelledby="headline">
      <img src={settings.hero} fetchPriority="high" alt="ورودی با درب ضد سرقت کلاسیک مشکی و طلایی" className={settings.hero === defaults.hero ? "hero-art" : "hero-art custom-art"}/>
      <div className="hero-shade"/>
      <div className="hero-layout wrap">
        <div className="hero-copy">
          <h1 className={settings.headline.length > 17 ? "long" : ""} id="headline"><span>{settings.headline}</span></h1>
          <h2>{settings.subtitle}</h2>
          <Ornament/>
          <p>{settings.description}</p>
          <a className="show-models" href={products.length ? "#models" : "/contact"}>
            {settings.button}<span><ArrowLeft strokeWidth={3}/></span>
          </a>
        </div>
      </div>
    </section>
    <Benefits settings={settings}/>
    {!!products.length && <section className="showcase" id="models">
      <SectionTitle title={settings.showcase}/>
      <Catalog products={products} settings={settings} compact/>
    </section>}
    <Ribbon text={settings.slogan}/>
  </>;
}
