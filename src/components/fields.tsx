"use client";

import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { mismatch } from "@/lib/store";
import { Notice } from "./dialog";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {label: string; note?: string};
export function Field({label, note, className = "", ...input}: InputProps) {
  const id = useId();
  return <div className={`field ${className}`}>
    <label htmlFor={id}>{label}{note && <small>{note}</small>}</label>
    <input id={id} {...input}/>
  </div>;
}
export function Area({label, note, className = "", ...input}: TextareaHTMLAttributes<HTMLTextAreaElement> & {label: string; note?: string}) {
  const id = useId();
  return <div className={`field ${className}`}>
    <label htmlFor={id}>{label}{note && <small>{note}</small>}</label>
    <textarea id={id} {...input}/>
  </div>;
}
export function Password({name = "password", label = "رمز عبور", note, ...rest}: Partial<InputProps>) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  return <div className="field">
    <label htmlFor={id}>{label}{note && <small>{note}</small>}</label>
    <div className="password-field">
      <input id={id} name={name} dir="ltr" type={visible ? "text" : "password"} required maxLength={128} autoComplete="current-password" {...rest}/>
      <button type="button" className="icon-btn" aria-label={`${visible ? "پنهان کردن" : "نمایش"} ${label}`} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={19}/> : <Eye size={19}/>}</button>
    </div>
  </div>;
}
export function PasswordPair({admin = false, change = false}: {admin?: boolean; change?: boolean}) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const different = !!second && first !== second;
  return <>
    <Password label={change ? "رمز عبور جدید" : "رمز عبور"} name="password" value={first} onChange={e => setFirst(e.target.value)} note={admin ? "حداقل ۱۲ نویسه" : "حداقل ۸ نویسه"} autoComplete="new-password"/>
    <Password label={change ? "تأیید رمز عبور جدید" : "تأیید رمز عبور"} name="confirmation" value={second} aria-invalid={different} onChange={e => setSecond(e.target.value)} autoComplete="new-password"/>
    {different && <Notice error={mismatch}/>}
  </>;
}
export function readForm(element: HTMLFormElement) {
  return Object.fromEntries(Array.from(new FormData(element), ([key, value]) => [key, String(value)])) as Record<string, string>;
}
export function validateForm(data: Record<string,string>) {
  if (data.confirmation && data.confirmation !== data.password) return mismatch;
  if (Object.values(data).some(value => !value.trim())) return "لطفاً همهٔ قسمت‌ها را کامل کنید.";
  return "";
}
