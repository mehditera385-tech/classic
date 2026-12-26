"use client";

import Link from "next/link";
import { Star, Check, ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { request, errorText } from "@/lib/client";
import { persianDigits, surveyCategories } from "@/lib/store";
import { Area } from "./fields";
import { Notice, Spinner } from "./dialog";

const ratings = ["یک تا پنج ستاره انتخاب کنید", "خیلی ضعیف", "ضعیف", "متوسط", "خوب", "عالی"];
export function SurveyForm({question}: {question: string}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [category, setCategory] = useState(surveyCategories[0]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!rating) return setError("لطفاً از یک تا پنج ستاره به ما امتیاز بدهید.");
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await request("/api/survey", {rating, category, text});
      setSent(true);
    } catch(e) {setError(errorText(e));}
    finally {setBusy(false);}
  }
  if (sent) return <div className="panel survey-panel survey-sent" role="status">
    <div className="round-mark"><Check size={36}/></div>
    <h2>نظر شما ثبت شد.</h2><p>از وقتی که برای بهتر شدن خدمات ما گذاشتید سپاسگزاریم.</p>
    <Link href="/" className="outline-btn">بازگشت به صفحه اصلی<ArrowLeft size={18}/></Link>
  </div>;
  return <form className="panel survey-panel" noValidate onSubmit={submit}>
    <fieldset className="rate-field">
      <legend>{question}</legend>
      <div className="rating" onMouseLeave={() => setHover(0)}>
        {[1,2,3,4,5].map(i => <label key={i} onMouseEnter={() => setHover(i)}>
          <input type="radio" name="stars" value={i} checked={rating === i} onChange={() => {setRating(i); setError("");}} aria-label={`${persianDigits(i)} ستاره`}/>
          <Star aria-hidden="true" strokeWidth={1.5} className={i <= (hover || rating) ? "chosen" : ""}/>
        </label>)}
      </div>
      <p aria-live="polite">{ratings[hover || rating]}</p>
    </fieldset>
    <fieldset className="survey-topics">
      <legend>موضوع نظر شما</legend>
      <div className="category-tabs">
        {surveyCategories.map(title => <button type="button" aria-pressed={category === title} key={title} onClick={() => setCategory(title)}>{title}</button>)}
      </div>
    </fieldset>
    <Area label="دیدگاه یا پیشنهاد شما" note="اختیاری" rows={4} maxLength={1600} value={text} onChange={e => setText(e.target.value)} placeholder="تجربهٔ خود را برایمان بنویسید…"/>
    <Notice error={error}/>
    <button className="gold-btn" disabled={busy} type="submit">ثبت نظر{busy ? <Spinner/> : <ArrowLeft size={18}/>}</button>
  </form>;
}
