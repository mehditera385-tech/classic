"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Download, FileJson, PencilLine, Plus, Save, Trash2, Upload } from "lucide-react";
import { defaults, optionalContactFields, persianDigits, type Product, type Settings } from "@/lib/store";
import { Confirm, Modal, Notice, Spinner } from "../dialog";
import { Area, Field } from "../fields";
import { type EditorProps } from "./common";
import { ImageField } from "./media";

const grouped: Record<"website" | "contact" | "about", {title:string; fields: [keyof Settings,string,number,number?][] }[]> = {
  website:[
    {title:"نام و معرفی سایت",fields:[["name","نام سایت",24],["headline","عنوان اصلی",48],["subtitle","زیرعنوان",70],["button","متن دکمهٔ محصولات",30],["description","توضیح زیر عنوان",200,2]]},
    {title:"مزیت‌ها و ویترین",fields:[["security","متن قفل",42],["design","متن الماس",42],["service","متن نشان",42],["warranty","متن سپر",42],["showcase","عنوان ویترین مدل‌ها",80],["slogan","شعار پایین صفحه",180]]},
  ],
  contact:[
    {title:"راه‌های ارتباطی",fields:[["phone","شماره تماس اصلی",24],["secondPhone","شماره تماس دوم",24],["instagram","نام کاربری اینستاگرام",180],["email","رایانامه",180],["hours","ساعت پاسخ‌گویی",180],["address","نشانی",400,3],["contactIntro","متن صفحهٔ تماس با ما",1200,4]]},
    {title:"پشتیبانی",fields:[["supportIntro","پیام خوشامدگویی گفت‌وگو",600,3]]},
  ],
  about:[
    {title:"درباره ما",fields:[["aboutTitle","عنوان معرفی",180],["about","متن درباره ما",6000,9]]},
    {title:"نظرسنجی",fields:[["surveyQuestion","پرسش نظرسنجی",260,2]]},
  ],
};
function DataEditor({store, publish, error, saving, close}: EditorProps & {close:()=>void}) {
  const input = useRef<HTMLInputElement>(null);
  const [value,setValue] = useState(() => JSON.stringify({settings:store.settings, products:store.products},null,2));
  const [issue,setIssue] = useState("");
  function download() {
    const url = URL.createObjectURL(new Blob([value],{type:"application/json"}));
    const a = document.createElement("a"); a.href=url; a.download="classic-content.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function load(e:ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value="";
    if (!file) return;
    if (!file.name.endsWith(".json") || file.size > 420*1024) return setIssue("یک فایل محتوای معتبر با حجم حداکثر ۴۲۰ کیلوبایت انتخاب کنید.");
    setValue(await file.text()); setIssue("");
  }
  async function save() {
    setIssue("");
    try {
      const data = JSON.parse(value);
      if (!data?.settings || !Array.isArray(data?.products)) throw new Error();
      if (await publish({...store,settings:data.settings,products:data.products})) close();
    } catch {setIssue("فایل محتوای سایت ساختار درستی ندارد. نشانه‌ها و نام فیلدها را بررسی کنید.");}
  }
  return <Modal className="data-modal" title="ویرایش فایل محتوای سایت" close={close}>
    <div className="form-grid">
      <p>این فایل فقط شامل تنظیمات و مدل‌هاست. عکس‌ها به‌صورت نشانی ذخیره می‌شوند. کد اجرایی قابل بارگذاری نیست.</p>
      <div className="button-row">
        <button type="button" className="outline-btn" onClick={download}><Download size={17}/>دریافت نسخه</button>
        <button type="button" className="outline-btn" onClick={() => input.current?.click()}><Upload size={17}/>خواندن فایل</button>
        <input type="file" ref={input} hidden accept="application/json,.json" aria-label="فایل محتوا" onChange={load}/>
      </div>
      <Area dir="ltr" label="کد فایل محتوا" rows={12} spellCheck={false} value={value} onChange={e => {setValue(e.target.value); setIssue("");}}/>
      <Notice error={issue || error}/>
      <button type="button" className="gold-btn" disabled={saving} onClick={save}>{saving ? <Spinner/> : <Save size={17}/>}ذخیره و انتشار فایل</button>
    </div>
  </Modal>;
}
export function ContentEditor(props:EditorProps & {section:keyof typeof grouped}) {
  const {section,store,update,publish,saving,error} = props;
  const [advanced,setAdvanced] = useState(false);
  function set(key:keyof Settings, value:string) {
    update({...store, settings:{...store.settings,[key]:value}});
  }
  return <div className="content-editor">
    {section === "website" && <section className="office-section panel">
      <div className="line-between list-head"><h2>تصاویر سایت</h2><button className="text-link" type="button" onClick={() => setAdvanced(true)}><FileJson size={17}/>فایل محتوا</button></div>
      <div className="settings-pictures">
        {([["hero","عکس پس‌زمینهٔ اصلی"],["background","پس‌زمینهٔ ویترین و صفحات"],["logo","لوگوی سایت"]] as const).map(([key,label]) => <ImageField label={label} key={key} value={store.settings[key]} original={defaults[key]} change={value => set(key,value)}/>)}
      </div>
      <p>برای عکس اصلی از تصویر افقی استفاده کنید و سوژه را سمت چپ قرار دهید تا متن سمت راست خوانا بماند.</p>
    </section>}
    {grouped[section].map(group => <section className="office-section panel" key={group.title}>
      <h2>{group.title}</h2>
      {section === "contact" && group.title === "راه‌های ارتباطی" && <p>شمارهٔ اصلی در سربرگ، پاورقی، تماس با ما و پشتیبانی نمایش داده می‌شود. فیلدهای اختیاری خالی در سایت نشان داده نمی‌شوند.</p>}
      <fieldset disabled={saving} className="editor-grid">
        {group.fields.map(([key,label,maxLength,rows]) => {
          const optional = optionalContactFields.includes(key);
          const attrs = {label, name:key, maxLength, note:optional ? "اختیاری" : undefined, value:store.settings[key]};
          if (key === "instagram") return <Field {...attrs} key={key} dir="ltr" autoCapitalize="none" spellCheck={false} placeholder={`@${defaults.instagram}`} onChange={e => set(key,e.target.value)}/>;
          return rows ? <Area {...attrs} key={key} className="wide-field" rows={rows} onChange={e => set(key,e.target.value)}/> : <Field {...attrs} key={key} dir={["phone","secondPhone","email"].includes(key) ? "ltr" : "rtl"} onChange={e => set(key,e.target.value)}/>;
        })}
      </fieldset>
    </section>)}
    <Notice error={error}/>
    <button className="gold-btn editor-publish" type="button" disabled={saving} onClick={() => publish(store)}>{saving ? <Spinner/> : <Save size={18}/>}ذخیره و انتشار تغییرات</button>
    {advanced && <DataEditor {...props} close={() => setAdvanced(false)}/>}
  </div>;
}

const blank:Product = {name:"",code:"",style:"",color:"",description:"",image:""};
export function ProductsEditor({store, update, publish, saving, error}: EditorProps) {
  const [index,setIndex] = useState<number|null>(null);
  const [row,setRow] = useState<Product>(blank);
  const [remove,setRemove] = useState<number|null>(null);
  const [issue,setIssue] = useState("");
  const list = store.products;
  function open(i:number) {setIssue(""); setRow(list[i] || blank); setIndex(i);}
  function move(i:number,delta:number) {
    const products = list.slice();
    [products[i],products[i+delta]] = [products[i+delta],products[i]];
    update({...store,products});
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (index === null) return;
    if (Object.values(row).some(v=>!v.trim())) return setIssue("تصویر را انتخاب و همهٔ مشخصات مدل را کامل کنید.");
    setIssue("");
    const products = list.slice(); products[index] = row;
    if (await publish({...store,products})) setIndex(null);
  }
  async function drop() {
    if (remove === null) return;
    await publish({...store,products:list.filter((_,i) => i !== remove)});
    setRemove(null);
  }
  return <section className="office-section panel">
    <div className="line-between list-head"><h2>مدل‌های درب</h2><button className="gold-btn" disabled={saving} type="button" onClick={() => open(list.length)}><Plus size={17}/>افزودن مدل</button></div>
    <p>چهار مدل اول در صفحهٔ اصلی نمایش داده می‌شوند. برای جابه‌جایی از فلش‌ها استفاده کنید و ترتیب جدید را ذخیره کنید.</p>
    <div className="office-list">{list.map((p,i) => <div className="model-row" key={p.code}>
      <div className="sorting">
        <button type="button" className="icon-btn" disabled={!i || saving} aria-label="یک ردیف بالاتر" onClick={() => move(i,-1)}><ArrowUp size={15}/></button>
        <button type="button" className="icon-btn" disabled={i === list.length-1 || saving} aria-label="یک ردیف پایین‌تر" onClick={() => move(i,1)}><ArrowDown size={15}/></button>
      </div>
      <img src={p.image} alt={p.name}/>
      <div className="model-info"><b>{p.name}</b><small>کد {persianDigits(p.code)} • {p.style} • {p.color}</small></div>
      <div className="button-row"><button type="button" className="muted-btn" onClick={() => open(i)}><PencilLine size={16}/>ویرایش</button><button className="icon-btn remove-btn" type="button" aria-label="حذف مدل" onClick={() => setRemove(i)}><Trash2 size={18}/></button></div>
    </div>)}</div>
    {index !== null && <Modal title={index === list.length ? "افزودن مدل" : "ویرایش مدل"} close={() => setIndex(null)} className="model-modal">
      <form onSubmit={save} noValidate className="form-grid">
        <div className="model-inputs">
          <ImageField label="عکس مدل" value={row.image} change={image => setRow({...row,image})}/>
          <div className="form-grid">
            <Field label="نام مدل" value={row.name} onChange={e => setRow({...row,name:e.target.value})} maxLength={75}/>
            <Field label="کد مدل" value={row.code} onChange={e => setRow({...row,code:e.target.value})} maxLength={40}/>
            <Field label="سبک" placeholder="مانند کلاسیک یا مدرن" value={row.style} onChange={e => setRow({...row,style:e.target.value})} maxLength={36}/>
            <Field label="رنگ" value={row.color} onChange={e => setRow({...row,color:e.target.value})} maxLength={60}/>
          </div>
        </div>
        <Area label="توضیحات مدل" rows={3} value={row.description} onChange={e => setRow({...row,description:e.target.value})} maxLength={1400}/>
        <Notice error={issue || error}/>
        <button type="submit" className="gold-btn" disabled={saving}>{saving ? <Spinner/> : <Save size={17}/>}ذخیره و انتشار</button>
      </form>
    </Modal>}
    {remove !== null && <Confirm title="حذف مدل" detail={`مدل «${list[remove]?.name}» از محصولات سایت حذف شود؟`} confirm={drop} close={() => setRemove(null)} busy={saving}/>}
  </section>;
}
