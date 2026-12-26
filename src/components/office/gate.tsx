"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FileCheck2, FileKey, LockKeyhole } from "lucide-react";
import { errorText, request } from "@/lib/client";
import { mismatch } from "@/lib/store";
import { Field, Password, PasswordPair, readForm, validateForm } from "../fields";
import { Notice, Spinner } from "../dialog";

type GateProps = {enrolled:boolean; enabled:boolean; installed:boolean; brand:string; logo:string};
export function Gate({enrolled, enabled, installed, brand, logo}: GateProps) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState("");
  const [fromFile, setFromFile] = useState(false);
  const [reading, setReading] = useState(false);
  const receipt = useRef<HTMLInputElement>(null);

  // Only populate the existing input locally. The picker has no form name;
  // the file itself is never sent, logged or saved in browser storage.
  async function openReceipt(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || enrolled || !installed || reading || busy) return;
    setFromFile(false);
    setKey("");
    setError("");
    setReading(true);
    try {
      if (!/^(?:ADMIN-KEY|owner-key)(?: \(\d+\))?\.txt$/i.test(file.name) || file.size > 160) throw Error();
      const content = (await file.text()).trim();
      if (!/^[a-zA-Z0-9_-]{32,128}$/.test(content)) throw Error();
      setKey(content);
      setFromFile(true);
    } catch {
      setError("فایل کلید خوانده نشد. فایل ADMIN-KEY.txt همین بسته را انتخاب کنید یا متن کلید را وارد کنید.");
    } finally {setReading(false);}
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || reading) return;
    const data = readForm(e.currentTarget);
    const invalid = validateForm(data);
    if (invalid) {setError(invalid === mismatch ? "" : invalid); return;}
    setBusy(true);
    try {
      await request("/api/manage/auth", {...data, action: enrolled ? "login" : "activate"});
      window.location.reload();
    } catch(e) {setError(errorText(e)); setBusy(false);}
  }
  return <main className="gate-screen">
    <div className="panel gate">
      <img src={logo} alt={brand} width="72" height="70"/>
      <h1 className="gold-text">{enrolled ? "ورود به مدیریت" : "فعال‌سازی مدیریت"}</h1>
      <p>{enrolled ? `پنل اختصاصی ${brand}` : installed ? <>فایل <bdi dir="ltr">ADMIN-KEY.txt</bdi> همین بسته را انتخاب کنید یا کلید را وارد کنید. سپس نام کاربری و رمز عبور مدیر را بسازید.</> : "کلید این محیط را وارد کنید. کلید بستهٔ نصب را فقط در دامنهٔ خودتان استفاده کنید."}</p>
      <form className="form-grid" noValidate onSubmit={submit} onInput={() => setError("")}>
        {!enrolled && <div className="enroll-key">
          <Password name="key" autoComplete="off" label="کلید راه‌اندازی" autoCapitalize="none" spellCheck={false} value={key} readOnly={reading} onChange={e=>{setKey(e.target.value);setFromFile(false);}}/>
          {installed && <>
            <input type="file" ref={receipt} hidden accept=".txt,text/plain" onChange={openReceipt} aria-label="برگهٔ کلید مدیر"/>
            <button type="button" className="receipt-picker" onClick={()=>receipt.current?.click()} disabled={reading || busy}>
              {reading ? <Spinner/> : fromFile ? <FileCheck2 size={18}/> : <FileKey size={18}/>}
              <span aria-live="polite">{fromFile ? "کلید خوانده شد؛ انتخاب فایل دیگر" : "انتخاب فایل کلید"}</span>
            </button>
          </>}
        </div>}
        <Field label="نام کاربری مدیر" name={enrolled ? "identifier" : "username"} dir="auto" autoComplete="username" maxLength={36} required/>
        {enrolled ? <Password/> : <PasswordPair admin/>}
        {enabled && <>
          <Password name="token" label="کد رمزساز یا کلید بازیابی" autoComplete="one-time-code" maxLength={48}/>
          <small>استفاده از کلید بازیابی به‌جای کد، ورود دومرحله‌ای را غیرفعال می‌کند.</small>
        </>}
        <Notice error={error}/>
        <button className="gold-btn" type="submit" disabled={busy || reading}>{busy ? <Spinner/> : <LockKeyhole size={18}/>}{enrolled ? "ورود به پنل" : "فعال‌سازی و ورود"}</button>
      </form>
    </div>
  </main>;
}
