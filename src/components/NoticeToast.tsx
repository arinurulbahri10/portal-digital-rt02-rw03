import type { Notice } from "../types";

type NoticeToastProps = {
  notice: Notice;
  onDismiss: () => void;
};

export function NoticeToast({ notice, onDismiss }: NoticeToastProps) {
  return (
    <div className={`notice ${notice.type === "error" ? "notice-error" : "notice-success"}`}>
      <span>{notice.type === "success" ? "✓" : "!"}</span>
      <span>{notice.text}</span>
      <button className="notice-dismiss" onClick={onDismiss}>×</button>
    </div>
  );
}
