import { useEffect } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import type { Notice } from "../types";

type NoticeToastProps = {
  notice: Notice;
  onDismiss: () => void;
};

export function NoticeToast({ notice, onDismiss }: NoticeToastProps) {
  const isError = notice.type === "error";

  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, isError ? 6000 : 4200);
    return () => window.clearTimeout(timeout);
  }, [notice, isError, onDismiss]);

  return (
    <div
      className={`notice ${isError ? "notice-error" : "notice-success"}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <span className="notice-icon" aria-hidden="true">
        {isError ? <AlertCircle size={25} strokeWidth={2.2} /> : <CheckCircle2 size={27} strokeWidth={2.2} />}
      </span>
      <span className="notice-message">{notice.text}</span>
      <button
        type="button"
        className="notice-dismiss"
        onClick={onDismiss}
        aria-label="Tutup pemberitahuan"
      >
        <X size={19} />
      </button>
    </div>
  );
}
