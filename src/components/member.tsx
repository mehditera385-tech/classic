"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Headset, KeyRound, LogOut, Save, UserRound, UserRoundCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { errorText, request } from "@/lib/client";
import { displayName, mismatch, phoneText, type Account } from "@/lib/store";
import { Field, Password, PasswordPair, readForm, validateForm } from "./fields";
import { Notice, Spinner } from "./dialog";

export function Logout({url = "/api/account", destination = "/"}: {url?: string; destination?: string}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function exit() {
    setBusy(true);
    try { await request(url, {action: "logout"}); window.location.replace(destination); }
    catch(e) {setError(errorText(e)); setBusy(false);}
  }
  return <><button type="button" className="log-out" disabled={busy} onClick={exit}>{busy ? <Spinner/> : <LogOut size={18}/>}خروج از حساب</button><Notice error={error}/></>;
}
export function PasswordChange({url = "/api/account", factor = false}: {url?: string; factor?: boolean}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({error: "", success: ""});
  const [version, setVersion] = useState(0);
  async function update(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = readForm(e.currentTarget);
    const error = validateForm(data);
    if (error) {setStatus({error: error === mismatch ? "" : error, success: ""}); return;}
    if (busy) return;
    setBusy(true);
    try {
      await request(url, {...data, action: "password"});
      setVersion(v => v + 1);
      setStatus({error: "", success: "رمز عبور تغییر کرد و نشست‌های دیگر بسته شدند."});
    } catch (e) {setStatus({error: errorText(e), success:""});}
    finally {setBusy(false);}
  }
  return <form className="form-grid" key={version} onSubmit={update} noValidate onInput={() => setStatus({error: "", success: ""})}>
    <Password name="currentPassword" label="رمز عبور فعلی"/>
    <PasswordPair change admin={url !== "/api/account"}/>
    {factor && <Field label="کد برنامهٔ رمزساز" name="token" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required/>}
    <Notice {...status}/>
    <button className="gold-btn" disabled={busy} type="submit">{busy ? <Spinner/> : <KeyRound size={18}/>}تغییر رمز عبور</button>
  </form>;
}
function MemberForm({mode, destination, account}: {mode: "register" | "login" | "profile"; destination?: string; account?: Account}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = readForm(form);
    const validation = validateForm(data);
    if (validation) {setError(validation === mismatch ? "" : validation); return;}
    if (busy) return;
    setBusy(true);
    try {
      await request("/api/account", {...data, action: mode});
      if (mode === "profile") {
        (form.elements.namedItem("currentPassword") as HTMLInputElement).value = "";
        setSuccess("اطلاعات حساب ذخیره شد.");
        router.refresh();
        setBusy(false);
      } else {
        window.location.replace(destination === "support" ? "/support" : "/account");
      }
    } catch (e) {setError(errorText(e)); setBusy(false);}
  }
  return <form noValidate onSubmit={submit} onInput={() => {setError(""); setSuccess("");}} className="form-grid">
    {mode === "login" ? <>
      <Field label="نام کاربری یا شماره تلفن همراه" name="identifier" autoComplete="username" autoCapitalize="none" required maxLength={60} dir="auto"/>
      <Password/>
    </> : <>
      <Field label="نام" name="firstName" autoComplete="given-name" required maxLength={50} defaultValue={account?.firstName}/>
      <Field label="نام خانوادگی" name="lastName" autoComplete="family-name" required maxLength={65} defaultValue={account?.lastName}/>
      <Field label="نام کاربری" name="username" autoComplete="username" autoCapitalize="none" dir="auto" note="حداقل ۳ نویسه، بدون فاصله" required maxLength={36} defaultValue={account?.username || ""}/>
      <Field label="شماره تلفن همراه" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required maxLength={22} defaultValue={account?.phone || ""}/>
      {mode === "register" ? <PasswordPair/> : <Password name="currentPassword" label="رمز عبور فعلی"/>}
    </>}
    <Notice error={error} success={success}/>
    <button type="submit" className="gold-btn submit-member" disabled={busy}>
      {mode === "register" ? "ثبت‌نام و ورود" : mode === "profile" ? "ذخیره تغییرات" : "ورود به حساب"}
      {busy ? <Spinner/> : mode === "profile" ? <Save size={18}/> : <ArrowLeft size={19}/>}
    </button>
  </form>;
}

export function Access({mode, photo, brand, destination}: {mode: "register" | "login"; photo: string; brand: string; destination?: string}) {
  const login = mode === "login";
  const suffix = destination === "support" ? "?next=support" : "";
  return <div className={`inner-page access-page ${login ? "sign-in" : "sign-up"}`}>
    <div className="access-card panel">
      <div className="access-form">
        <div className="access-tabs" aria-label="انتخاب ورود یا ثبت‌نام">
          <Link href={`/login${suffix}`} aria-current={login ? "page" : undefined}>ورود</Link>
          <Link href={`/register${suffix}`} aria-current={!login ? "page" : undefined}>ثبت‌نام</Link>
        </div>
        <h1>{login ? "ورود به حساب کاربری" : "ایجاد حساب کاربری"}</h1>
        {!login && <p className="form-intro">پس از ثبت‌نام، بدون کد پیامکی وارد حساب می‌شوید.</p>}
        <MemberForm mode={mode} destination={destination}/>
        <p className="switch-auth">{login ? "حساب کاربری ندارید؟" : "قبلاً ثبت‌نام کرده‌اید؟"}<Link className="text-link" href={`${login ? "/register" : "/login"}${suffix}`}>{login ? "ثبت‌نام کنید" : "وارد شوید"}</Link></p>
      </div>
      <div className="access-image" aria-hidden="true"><img src={photo} alt=""/><b>{brand}</b></div>
    </div>
  </div>;
}
export function AccountPage({account}: {account: Account}) {
  const [password, setPassword] = useState(false);
  return <div className="inner-page">
    <div className="account-layout wrap">
      <aside className="account-menu panel">
        <div className="round-mark"><UserRoundCheck size={32}/></div>
        <h1>{displayName(account)}</h1>
        <p dir="ltr">{phoneText(account.phone || "")}</p>
        <nav>
          <button type="button" aria-pressed={!password} onClick={() => setPassword(false)}><UserRound size={19}/>مشخصات حساب</button>
          <button type="button" aria-pressed={password} onClick={() => setPassword(true)}><KeyRound size={19}/>تغییر رمز عبور</button>
          <Link href="/support"><Headset size={19}/>گفت‌وگو با پشتیبانی</Link>
          <Logout/>
        </nav>
      </aside>
      <section className="panel account-info">
        <h2>{password ? "تغییر رمز عبور" : "مشخصات حساب"}</h2>
        {password ? <PasswordChange/> : <MemberForm account={account} mode="profile"/>}
      </section>
    </div>
  </div>;
}
