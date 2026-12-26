"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, Headset, Phone, Search, X } from "lucide-react";
import { digits, persianDigits, type Product, type Settings } from "@/lib/store";
import { Modal } from "./dialog";

export function Catalog({settings, products, compact = false}: {settings: Settings; products: Product[]; compact?: boolean}) {
  const [selected, setSelected] = useState<Product | null>(null);
  const [style, setStyle] = useState("");
  const [query, setQuery] = useState("");
  const normalize = (v: string) => digits(v.trim().toLowerCase()).replace(/ي/g, "ی").replace(/ك/g, "ک");
  const list = compact ? products.slice(0, 4) : products.filter(p => (!style || p.style === style) && normalize([p.name, p.style, p.color, p.code].join(" ")).includes(normalize(query)));
  const categories = Array.from(new Set(products.map(p => p.style)));
  return <>
    {!compact && <div className="filters">
      <div className="category-tabs">{["", ...categories].map(s => <button key={s} type="button" aria-pressed={style === s} onClick={() => setStyle(s)}>{s || "همه مدل‌ها"}</button>)}</div>
      <div className="search-field"><Search size={19}/><input value={query} onChange={e => setQuery(e.target.value)} type="text" placeholder="جست‌وجوی نام، رنگ یا کد مدل" aria-label="جست‌وجو در مدل‌ها"/>{query && <button type="button" className="icon-btn" onClick={() => setQuery("")} aria-label="پاک کردن جست‌وجو"><X size={17}/></button>}</div>
    </div>}
    {list.length > 0 ? <div className={compact ? "exhibit" : "catalog-grid"}>
      {list.map(p => <button type="button" key={p.code} className="door" onClick={() => setSelected(p)} aria-label={`مشاهده مشخصات ${p.name}`}>
        <div className="door-picture"><img loading={compact ? "eager" : "lazy"} src={p.image} alt={`درب ${p.style} ${p.color} ${p.name}`} width="400" height="700"/></div>
        <div className="door-caption">
          <span><b>{p.name}</b>{!compact && <small>کد {persianDigits(p.code)} • {p.style}</small>}</span><ChevronLeft size={21}/>
        </div>
      </button>)}
    </div> : <div className="empty-state"><p>مدلی با این مشخصات پیدا نشد.</p><button className="text-link" onClick={() => {setQuery(""); setStyle("");}}>نمایش همه مدل‌ها</button></div>}
    {compact && products.length > 4 && <Link className="outline-btn all-models" href="/products">همه مدل‌ها <ArrowLeft size={19}/></Link>}
    {selected && <Modal title={selected.name} className="product-modal" close={() => setSelected(null)}>
      <div className="product-view">
        <div className="detail-photo"><img src={selected.image} alt={selected.name}/></div>
        <div className="detail-content">
          <p>{selected.description}</p>
          <dl>{[["کد مدل", persianDigits(selected.code)], ["سبک", selected.style], ["رنگ", selected.color]].map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
          <Link href={`/support?model=${encodeURIComponent(selected.code)}`} className="gold-btn"><Headset size={19}/>مشاوره و استعلام قیمت</Link>
          <a className="outline-btn" href={`tel:${settings.phone}`}><Phone size={18}/>تماس با فروش</a>
        </div>
      </div>
    </Modal>}
  </>;
}
