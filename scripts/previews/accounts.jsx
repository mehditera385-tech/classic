// The standalone previews never request, store or submit credentials.
import { useState } from 'react';
import { ArrowLeft, Headset, KeyRound, LogOut, RotateCcw, ShieldCheck, UserRoundCheck } from 'lucide-react';
import Link from './navigation.mjs';
import { session } from './model.mjs';
import { Field } from '@/components/fields';
import { Notice } from '@/components/dialog';
import { displayName, mismatch, registrationFields } from '@/lib/store';

const passwordMask='••••••••••••';
export function Access({mode, photo, brand, destination}) {
  const login=mode==='login';
  const suffix = destination==='support' ? '?next=support' : '';
  const [showError,setShowError]=useState(false);
  function demo() {
    session.member = session.profile;
    location.hash = destination==='support' ? '/support' : '/account';
  }
  return <div className={`inner-page access-page ${login?'sign-in':'sign-up'}`}>
    <div className="access-card panel">
      <div className="access-form">
        <div className="access-tabs">
          <Link href={'/login'+suffix} aria-current={login?'page':undefined}>ورود</Link>
          <Link href={'/register'+suffix} aria-current={!login?'page':undefined}>ثبت‌نام</Link>
        </div>
        <h1>{login?'ورود به حساب کاربری':'ایجاد حساب کاربری'}</h1>
        <p className="form-intro">اطلاعات این نمونه از قبل پر شده است و نیازی به رمز واقعی نیست.</p>
        <div className="form-grid">
          {login ? <><Field readOnly label="نام کاربری یا شماره تلفن همراه" value={session.profile.username} dir="ltr"/><Field readOnly value={passwordMask} label="رمز عبور"/></> : <>
            {registrationFields.map(([key,title])=><Field key={key} label={title} readOnly value={session.profile[key] || (key==='confirmation' && showError ? '••••••' : passwordMask)} dir={key==='phone' || key==='username' ? 'ltr':'rtl'} aria-invalid={key==='confirmation' && showError}/>) }
            <Notice error={showError ? mismatch : ''}/>
            <button type="button" className="text-link" onClick={()=>setShowError(v=>!v)}>{showError?'یکسان کردن رمزهای نمونه':'نمایش هشدار اختلاف رمزها'}</button>
          </>}
          <button className="gold-btn" type="button" disabled={showError} onClick={demo}>{login?'ورود به حساب نمونه':'ثبت‌نام و ورود نمایشی'}<ArrowLeft size={19}/></button>
        </div>
        <p className="switch-auth">{login?'حساب کاربری ندارید؟':'قبلاً ثبت‌نام کرده‌اید؟'}<Link className="text-link" href={`${login?'/register':'/login'}${suffix}`}>{login?'ثبت‌نام کنید':'وارد شوید'}</Link></p>
      </div>
      <div className="access-image" aria-hidden="true"><img src={photo} alt=""/><b>{brand}</b></div>
    </div>
  </div>;
}
export function Logout() {
  return <button type="button" className="log-out" onClick={()=>location.reload()} title="بازنشانی پنل نمونه"><RotateCcw size={18}/>بازنشانی نمونه</button>;
}
function PasswordView() {
  return <div className="form-grid">{['رمز عبور فعلی','رمز عبور جدید','تأیید رمز عبور جدید'].map(label=><Field key={label} label={label} value={passwordMask} readOnly/>)}<p className="form-intro">در این فایل نمایشی، تغییر رمز عبور غیرفعال است.</p></div>;
}
export function AccountPage({account}) {
  const [password,setPassword]=useState(false);
  return <div className="inner-page"><div className="account-layout wrap">
    <aside className="account-menu panel">
      <div className="round-mark"><UserRoundCheck size={32}/></div><h1>{displayName(account)}</h1><p dir="ltr">{account.phone}</p>
      <nav>
        <button onClick={()=>setPassword(false)} aria-pressed={!password}><UserRoundCheck size={18}/>مشخصات حساب</button>
        <button onClick={()=>setPassword(true)} aria-pressed={password}><KeyRound size={18}/>تغییر رمز عبور</button>
        <Link href="/support"><Headset size={18}/>گفت‌وگو با پشتیبانی</Link>
        <button className="log-out" onClick={()=>{session.member=null; location.hash='/';}}><LogOut size={18}/>خروج از حساب</button>
      </nav>
    </aside>
    <section className="account-info panel">
      <h2>{password ? 'تغییر رمز عبور':'مشخصات حساب نمونه'}</h2>
      {password ? <PasswordView/> : <div className="form-grid">{registrationFields.slice(0,4).map(([key,title])=><Field readOnly key={key} label={title} value={account[key]} dir={key==='phone'||key==='username'?'ltr':'rtl'}/>)}<Link href="/support" className="gold-btn">ارتباط با پشتیبانی<Headset size={18}/></Link></div>}
    </section>
  </div></div>;
}
export function OwnerSecurity() {
  return <div className="owner-access">
    <section className="panel office-section owner-security">
      <div className="round-mark"><ShieldCheck size={30}/></div>
      <div className="line-between"><h2>ورود دومرحله‌ای مدیر</h2><b className="factor-state">نمایشی</b></div>
      <p>در پنل واقعی، می‌توانید برای ورود علاوه بر رمز عبور، کد شش‌رقمی برنامهٔ رمزساز را هم فعال کنید. این فایل به حساب مدیریت دسترسی ندارد.</p>
    </section>
    <section className="panel office-section owner-security"><div className="round-mark"><KeyRound size={29}/></div><h2>تغییر رمز عبور مدیر</h2><PasswordView/></section>
  </div>;
}
