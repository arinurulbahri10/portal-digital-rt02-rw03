import type { Notice } from "../types";

type NoticeToastProps = {
  notice: Notice;
  onDismiss: () => void;
};

export function NoticeToast({ notice, onDismiss }: NoticeToastProps) {
  const isError = notice.type === "error";

  return (
    <div
      className={`notice ${isError ? "notice-error" : "notice-success"}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <span aria-hidden="true">{isError ? "!" : "✓"}</span>
      <span>{notice.text}</span>
      <button
        type="button"
        className="notice-dismiss"
        onClick={onDismiss}
        aria-label="Tutup pemberitahuan"
      >
        ×
      </button>
    </div>
  );
}
