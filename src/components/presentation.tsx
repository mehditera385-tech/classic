import { Handshake } from "lucide-react";
import type { Settings } from "@/lib/store";

export function Ornament() {
  return <span className="ornament" aria-hidden="true"><i/><b/><i/></span>;
}
export function SectionTitle({title, main = false}: {title: string; main?: boolean}) {
  const Heading = main ? "h1" : "h2";
  return <Heading className="section-title"><i/><span className="gold-text">{title}</span><i/></Heading>;
}
const icons = {
  security: <>
    <circle cx="32" cy="32" r="27" strokeWidth="2.8"/>
    <path d="M22 29v-6a10 10 0 0 1 20 0v6" strokeWidth="3.6"/>
    <path stroke="none" fill="url(#metal-security)" fillRule="evenodd" d="M20 27h24a3.5 3.5 0 0 1 3.5 3.5V46a3.5 3.5 0 0 1-3.5 3.5H20a3.5 3.5 0 0 1-3.5-3.5V30.5A3.5 3.5 0 0 1 20 27Zm9.8 11.8-1 5.5h6.4l-1-5.5a3.6 3.6 0 1 0-4.4 0Z"/>
  </>,
  design: <>
    <circle cx="32" cy="32" r="27" strokeWidth="2.6"/>
    <path d="M11.5 27 21 15h22l9.5 12L32 52Z" strokeWidth="2.8"/>
    <path d="M12 27h40m-31-12 2.5 12L32 15l8.5 12 2.5-12M23.5 27 32 51l8.5-24" strokeWidth="2.15"/>
  </>,
  service: <>
    <path d="m18 40-5.4 17L24 53l6 8 4-14m12-7 5.4 17L40 53l-6 8-2-6" strokeWidth="2.9"/>
    <path d="m32 3 5.5 3.5 6.3-.2 3 5.4 5.6 3.2.1 6.2L56 27l-3.5 5.6-.1 6.3-5.6 3.1-3 5.5-6.3-.1L32 51l-5.5-3.6-6.3.1-3-5.5-5.6-3.1-.1-6.3L8 27l3.5-5.9.1-6.2 5.6-3.2 3-5.4 6.3.2Z" strokeWidth="3"/>
    <circle cx="32" cy="27" r="16.7" strokeWidth="2.1"/>
    <path fill="url(#metal-service)" stroke="none" d="m32 15 3.7 7.4 8.3 1.2-6 5.9 1.4 8.3L32 34l-7.4 3.8 1.4-8.3-6-5.9 8.3-1.2Z"/>
  </>,
  warranty: <>
    <path d="M32 4C25 9.8 17 13 9 14v15c0 15 10.5 25.5 23 31C44.5 54.5 55 44 55 29V14C47 13 39 9.8 32 4Z" strokeWidth="4"/>
    <path d="m20.5 31 8.2 8.2L44 23.5" strokeWidth="4.8"/>
  </>,
};
export function Benefits({settings}: {settings: Settings}) {
  return <section className="benefits" aria-label="مزایای کلاسیک درب"><ul>
    {(Object.keys(icons) as (keyof typeof icons)[]).map(key => <li key={key}>
      <svg className="benefit-icon" viewBox="0 0 64 64" width="60" height="60" fill="none" stroke={`url(#metal-${key})`} strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <defs><linearGradient id={`metal-${key}`} x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#d99426"/><stop offset=".25" stopColor="#ffe292"/><stop offset=".44" stopColor="#efb544"/><stop offset=".74" stopColor="#ffde7b"/><stop offset="1" stopColor="#c98b31"/>
        </linearGradient></defs>{icons[key]}
      </svg>
      <strong>{settings[key]}</strong>
    </li>)}
  </ul></section>;
}
export function Ribbon({text}: {text: string}) {
  return <div className="ribbon">
    <svg preserveAspectRatio="none" viewBox="0 0 1440 158" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ribbon-gold"><stop stopColor="#e5a239"/><stop offset=".18" stopColor="#ffe297"/><stop offset=".5" stopColor="#d8a444"/><stop offset=".83" stopColor="#ffe39a"/><stop offset="1" stopColor="#e4aa54"/></linearGradient>
      </defs>
      <path d="M0 91C380 120 337 40 656 44H794C1103 40 1250 158 1440 27V158H0Z" fill="#110e0b"/>
      <path d="M5 91C340 116 367 40 656 44H794C1103 40 1250 158 1440 27" stroke="url(#ribbon-gold)" strokeWidth="2.5"/>
      <path d="M0 0C210 23 307 134 600 138H840C1130 138 1274 54 1440 51V158H0Z" fill="url(#ribbon-gold)"/>
      <path d="M0 65C167 42 327 140 600 140H840C1130 140 1317 39 1440 51V158H0Z" fill="#100d0a"/>
    </svg>
    <div className="ribbon-content"><Handshake size={46} strokeWidth={2}/><strong>{text}</strong></div>
  </div>;
}
