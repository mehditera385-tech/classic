"use client";

import { useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { request, errorText } from "@/lib/client";
import { Field, Password, readForm, validateForm } from "../fields";
import { PasswordChange } from "../member";
import { Notice, Spinner } from "../dialog";

type Enrollment = {secret: string; uri: string};
export function OwnerSecurity({enabled,change,username}: {enabled:boolean; change:(enabled:boolean)=>void; username:string}) {
  const [key,setKey] = useState<Enrollment|null>(null);
  const [confirm,setConfirm] = useState(false);
  const [backup,setBackup] = useState("");
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  const [busy,setBusy] = useState(false);
  const url = "/api/manage/auth";
  async function start() {
    setError(""); setSuccess("");
    if (enabled) {setConfirm(true); return;}
    setBusy(true);
    try {setKey(await request<Enrollment>(url, {action:"prepare-factor"}));}
    catch(e) {setError(errorText(e));}
    finally {setBusy(false);}
  }
  async function apply(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = readForm(e.currentTarget);
    const validation = validateForm(data);
    if (validation) return setError(validation);
    setBusy(true); setError("");
    try {
      const result = await request<{backup?: string}>(url, {...data, secret:key?.secret, action:enabled ? "disable-factor" : "enable-factor"});
      setBackup(result.backup || "");
      setConfirm(false); setKey(null);
      change(!enabled);
      setSuccess(enabled ? "ورود دومرحله‌ای غیرفعال شد." : "ورود دومرحله‌ای فعال شد. کلید بازیابی خود را ذخیره کنید.");
    } catch(e) {setError(errorText(e));}
    finally {setBusy(false);}
  }
  return <div className="owner-access">
    <section className="panel office-section owner-security">
      <div className="round-mark"><ShieldCheck size={30}/></div>
      <div className="line-between"><h2>ورود دومرحله‌ای مدیر</h2><b className="factor-state" data-enabled={enabled}>{enabled ? "فعال" : "غیرفعال"}</b></div>
      <p>هنگام ورود، علاوه بر رمز عبور، کد شش‌رقمی برنامهٔ رمزساز را وارد کنید. این امکان فقط برای مدیریت است و به پیامک نیاز ندارد.</p>
      <Notice success={success}/>
      {key && <div className="otp-setup">
        <p>با برنامهٔ رمزساز این تصویر را اسکن کنید یا کلید زیر را به‌صورت دستی وارد کنید.</p>
        <QRCodeSVG value={key.uri} size={196} level="M" marginSize={4} title="نشان راه‌اندازی برنامهٔ رمزساز"/>
        <code dir="ltr">{key.secret}</code>
      </div>}
      {backup ? <div className="otp-setup backup-block">
        <p>این کلید فقط همین بار نمایش داده می‌شود. آن را جدا از رمز عبور در جایی امن نگه دارید. در صورت از دست دادن رمزساز، استفاده از این کلید همراه رمز عبور، ورود دومرحله‌ای را غیرفعال می‌کند.</p>
        <code dir="ltr">{backup}</code>
        <button type="button" className="outline-btn" onClick={() => {setBackup(""); setSuccess("");}}><Check size={17}/>کلید را ذخیره کردم</button>
      </div> : (key || confirm) ? <form className="form-grid factor-form" noValidate onSubmit={apply}>
        <Password name="currentPassword" label="رمز عبور فعلی"/>
        <Field name="token" label={enabled ? "کد رمزساز یا کلید بازیابی" : "کد برنامهٔ رمزساز"} required autoComplete="one-time-code" dir="ltr" inputMode={enabled ? "text" : "numeric"} maxLength={enabled ? 48 : 6}/>
        <Notice error={error}/>
        <div className="button-row">
          <button type="submit" className={enabled ? "danger-btn" : "gold-btn"} disabled={busy}>{busy && <Spinner/>}{enabled ? "تأیید غیرفعال‌سازی" : "تأیید و فعال‌سازی"}</button>
          <button type="button" className="muted-btn" disabled={busy} onClick={() => {setKey(null); setConfirm(false); setError("");}}>انصراف</button>
        </div>
      </form> : <div className="form-grid">
        <Notice error={error}/>
        <button type="button" className="outline-btn start-factor" onClick={start} disabled={busy}>{busy ? <Spinner/> : <Smartphone size={18}/>}{enabled ? "غیرفعال کردن ورود دومرحله‌ای" : "راه‌اندازی رمزساز"}</button>
      </div>}
    </section>
    <section className="panel office-section owner-security">
      <div className="round-mark"><KeyRound size={29}/></div>
      <h2>تغییر رمز عبور مدیر</h2>
      <p>برای حساب «{username}» یک رمز طولانی و اختصاصی انتخاب کنید. با تغییر رمز، همهٔ نشست‌های دیگر بسته می‌شوند.</p>
      <PasswordChange url={url} factor={enabled}/>
    </section>
  </div>;
}
