import { CheckCircle2, AlertCircle, AlertTriangle, X } from "lucide-react";
import type { Notice } from "../types";

type NoticeToastProps = { notice: Notice; onDismiss: () => void };

export function NoticeToast({ notice, onDismiss }: NoticeToastProps) {
  const isError = notice.type === "error";
  const isWarning = notice.type === "warning";
  const isSuccess = notice.type === "success";
  return (
    <div className="notice-dialog-backdrop" role="presentation" onClick={onDismiss}>
      <section className={`notice-dialog ${isError ? "notice-dialog-error" : isWarning ? "notice-dialog-warning" : "notice-dialog-success"}`} role={isError ? "alertdialog" : "dialog"} aria-modal="true" aria-labelledby="notice-dialog-title" aria-describedby="notice-dialog-message" onClick={event => event.stopPropagation()}>
        <span className="notice-dialog-icon" aria-hidden="true">{isError ? <AlertCircle size={34} strokeWidth={2.1}/> : isWarning ? <AlertTriangle size={36} strokeWidth={2.1}/> : <CheckCircle2 size={36} strokeWidth={2.1}/>}</span>
        <h2 id="notice-dialog-title">{isError ? "Gagal Diproses" : isWarning ? "Perlu Perhatian" : "Berhasil Disimpan"}</h2>
        <p id="notice-dialog-message">{notice.text}</p>
        <button type="button" className="notice-dialog-button" onClick={onDismiss}>Mengerti</button>
        <button type="button" className="notice-dialog-close" aria-label="Tutup pemberitahuan" onClick={onDismiss}><X size={18}/></button>
      </section>
    </div>
  );
}
