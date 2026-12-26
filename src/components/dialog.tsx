"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, X } from "lucide-react";

export function Modal({title, children, close, className = ""}: {title: string; children: ReactNode; close: () => void; className?: string}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog className={`modal ${className}`} ref={ref} aria-labelledby={id}
    onCancel={e => {e.preventDefault(); close();}} onClick={e => {if (e.target === e.currentTarget) close();}}>
    <div className="modal-body">
      <div className="line-between modal-title">
        <h2 id={id}>{title}</h2>
        <button className="icon-btn" type="button" onClick={close} aria-label="بستن پنجره"><X size={20}/></button>
      </div>
      {children}
    </div>
  </dialog>;
}
export function Notice({error, success}: {error?: string; success?: string}) {
  if (error) return <div className="notice error" role="alert"><AlertCircle size={19}/>{error}</div>;
  if (success) return <div className="notice ok" role="status"><CheckCircle2 size={19}/>{success}</div>;
  return null;
}
export function Confirm({title, detail, confirm, close, label = "حذف", busy = false}: {title: string; detail: string; confirm: () => void; close: () => void; label?: string; busy?: boolean}) {
  return <Modal title={title} close={close} className="confirm-modal">
    <p>{detail}</p>
    <div className="button-row">
      <button type="button" className="danger-btn" onClick={confirm} disabled={busy}>{busy && <Spinner/>}{label}</button>
      <button type="button" className="outline-btn" onClick={close}>انصراف</button>
    </div>
  </Modal>;
}
export function Spinner() {
  return <LoaderCircle role="status" aria-label="لطفاً صبر کنید" size={19} className="spinner"/>;
}
