import { Ban, CircleHelp, Trash2, TriangleAlert } from "lucide-react";
import type { Payment } from "../types";

type Confirmation = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type ActionDialogsProps = {
  cancelReasonPayment: Payment | null;
  cancelReasonDraft: string;
  onCancelReasonChange: (value: string) => void;
  onCancelReasonClose: () => void;
  onSubmitCancelReason: () => void;
  confirmation: Confirmation | null;
  onCloseConfirmation: () => void;
  onConfirmAction: (action: () => void) => void;
};

export function ActionDialogs({
  cancelReasonPayment,
  cancelReasonDraft,
  onCancelReasonChange,
  onCancelReasonClose,
  onSubmitCancelReason,
  confirmation,
  onCloseConfirmation,
  onConfirmAction,
}: ActionDialogsProps) {
  return <>
    {cancelReasonPayment && <div className="action-confirm-backdrop" role="presentation" onClick={onCancelReasonClose}>
      <section className="action-confirm-dialog cancel-reason-dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-reason-title" onClick={event => event.stopPropagation()}>
        <span className="action-confirm-icon is-danger"><Ban size={28}/></span>
        <h2 id="cancel-reason-title">Alasan Pembatalan</h2>
        <p>Masukkan alasan pembatalan pembayaran gabungan ini. Alasan wajib diisi minimal 5 karakter.</p>
        <label className="cancel-reason-label" htmlFor="cancel-reason-input">Alasan pembatalan</label>
        <textarea id="cancel-reason-input" className="cancel-reason-input" value={cancelReasonDraft} onChange={event => onCancelReasonChange(event.target.value)} placeholder="Tuliskan alasan pembatalan..." rows={3} maxLength={500}/>
        <small className="cancel-reason-counter">{cancelReasonDraft.trim().length}/500 karakter</small>
        <div className="action-confirm-actions">
          <button type="button" className="action-confirm-cancel" onClick={onCancelReasonClose}>Batal</button>
          <button type="button" className="action-confirm-submit is-danger" disabled={cancelReasonDraft.trim().length < 5} onClick={onSubmitCancelReason}>Lanjutkan</button>
        </div>
      </section>
    </div>}
    {confirmation && <div className="action-confirm-backdrop" role="presentation" onClick={onCloseConfirmation}>
      <section className="action-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="action-confirm-title" aria-describedby="action-confirm-message" onClick={event => event.stopPropagation()}>
        <span className={"action-confirm-icon " + (confirmation.tone === "danger" ? "is-danger" : confirmation.tone === "warning" ? "is-warning" : "is-primary")}>
          {confirmation.tone === "danger" ? <Trash2 size={29}/> : confirmation.tone === "warning" ? <TriangleAlert size={29}/> : <CircleHelp size={29}/>}
        </span>
        <h2 id="action-confirm-title">{confirmation.title}</h2>
        <p id="action-confirm-message">{confirmation.message}</p>
        {confirmation.details?.length ? <ul>{confirmation.details.map((detail, index) => <li key={index}>{detail}</li>)}</ul> : null}
        <div className="action-confirm-actions">
          <button type="button" className="action-confirm-cancel" onClick={onCloseConfirmation}>Batal</button>
          <button type="button" className={"action-confirm-submit " + (confirmation.tone === "danger" ? "is-danger" : confirmation.tone === "warning" ? "is-warning" : "")} onClick={() => onConfirmAction(confirmation.onConfirm)}>{confirmation.confirmLabel}</button>
        </div>
      </section>
    </div>}
  </>;
}
