"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { ApiError, errorText, request } from "@/lib/client";
import { digits, type Store } from "@/lib/store";
import { Notice, Spinner } from "../dialog";

export type EditorProps = {
  store: Store;
  update: (next: Store) => void;
  publish: (next: Store) => Promise<boolean>;
  saving: boolean;
  error: string;
};
export function useList<T>(view: "threads" | "customers" | "feedback" | "media", interval = 0) {
  const [data,setData] = useState<T[]>([]);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const count = useRef(0);
  const refresh = useCallback(async () => {
    const n = ++count.current;
    try {
      const items = await request<T[]>(`/api/manage?view=${view}`);
      if (count.current !== n) return;
      setData(items); setError("");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {setError("زمان ورود به پایان رسیده است. لطفاً صفحه را تازه کنید.");}
      else setError(errorText(e));
    } finally {setLoading(false);}
  }, [view]);
  useEffect(() => {
    const poll = () => {if (!document.hidden) refresh();};
    const start = window.setTimeout(refresh, 0);
    const timer = interval > 0 ? window.setInterval(poll, interval) : null;
    document.addEventListener("visibilitychange", poll);
    return () => {
      window.clearTimeout(start);
      if (timer) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [refresh, interval]);
  return {data, error, setError, loading, refresh};
}
export function Status({loading, error, empty}: {loading?: boolean; error?: string; empty?: string}) {
  return <>{loading ? <div className="empty-state"><Spinner/></div> : error ? <Notice error={error}/> : empty ? <div className="empty-state">{empty}</div> : null}</>;
}
export function AdminSearch({value, change, label = "جست‌وجوی نام یا شماره تلفن"}: {value: string; change: (q:string)=>void; label?: string}) {
  return <div className="search-field">
    <Search size={17}/>
    <input aria-label={label} placeholder={label} value={value} onChange={e => change(e.target.value)}/>
    {value && <button className="icon-btn" aria-label="پاک کردن" onClick={() => change("")}><X size={16}/></button>}
  </div>;
}
export function matches(q:string, ...parts: (string|null)[]) {
  const norm = (str:string) => digits(str).toLowerCase().replace(/[\s\u200c]/g, "").replace(/ي/g,"ی").replace(/ك/g, "ک");
  return norm(parts.join(" ")).includes(norm(q));
}
