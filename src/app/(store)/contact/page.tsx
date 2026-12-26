import { ArrowLeft, Clock3, ExternalLink, Headset, Mail, MapPin, PhoneCall, Smartphone, Star } from "lucide-react";
import Link from "next/link";
import { SectionTitle } from "@/components/presentation";
import { getStore } from "@/lib/server/content";
import { defaults, phoneText } from "@/lib/store";

export const metadata = {title: "تماس با ما"};
export default async function Contact() {
  const {settings} = await getStore();
  return <div className="inner-page info-page">
    <div className="wrap content-wrap">
      <SectionTitle main title="تماس با ما"/>
      <div className="contact-grid panel">
        <section className="contact-detail">
          <h2>ارتباط با {settings.name}</h2>
          <p>{settings.contactIntro}</p>
          <div className="contact-list">
            <a href={`tel:${settings.phone}`}><span><PhoneCall/></span><div><small>مشاوره و فروش</small><b dir="ltr">{phoneText(settings.phone)}</b></div></a>
            {settings.secondPhone && <a href={`tel:${settings.secondPhone}`}><span><Smartphone/></span><div><small>شماره تماس دوم</small><b dir="ltr">{phoneText(settings.secondPhone)}</b></div></a>}
            {settings.instagram && (
              <a className="instagram-link" href={`https://www.instagram.com/${settings.instagram}/`}
                target="_blank" rel="noopener noreferrer"
                aria-label={`اینستاگرام ${settings.name}، @${settings.instagram} (در برگهٔ جدید)`}>
                <span aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="2" width="20" height="20" rx="6"/>
                    <circle cx="12" cy="12" r="4.5"/>
                    <circle cx="17.75" cy="6.25" r="1.25" fill="currentColor" stroke="none"/>
                  </svg>
                </span>
                <div><small>اینستاگرام</small><b dir="ltr">{`@${settings.instagram}`}</b></div>
                <ExternalLink aria-hidden="true"/>
              </a>
            )}
            {settings.email && <a href={`mailto:${settings.email}`}><span><Mail/></span><div><small>رایانامه</small><b dir="ltr">{settings.email}</b></div></a>}
            {settings.hours && <div><span><Clock3/></span><div><small>ساعت پاسخ‌گویی</small><p>{settings.hours}</p></div></div>}
            {settings.address && <div><span><MapPin/></span><div><small>نشانی</small><p>{settings.address}</p></div></div>}
          </div>
          <Link className="text-link" href="/survey"><Star size={17}/>شرکت در نظرسنجی</Link>
        </section>
        <section className="contact-poster">
          <img src={settings.hero === defaults.hero ? "/images/entrance.jpg" : settings.hero} alt=""/>
          <div className="round-mark"><Headset size={32}/></div>
          <h2>گفت‌وگو با پشتیبانی</h2>
          <p>پیام یا عکس خود را برای ما بفرستید و پاسخ را در همان گفت‌وگو دریافت کنید.</p>
          <Link href="/support" className="gold-btn">شروع گفت‌وگو<ArrowLeft size={19}/></Link>
        </section>
      </div>
    </div>
  </div>;
}
