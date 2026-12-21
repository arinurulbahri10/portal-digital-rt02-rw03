import type { Bill } from "../types";

type Props = {
  bill: Bill;
  familyName: string;
  familyCode: string;
  periodName: string;
  paid: number;
  remaining: number;
  statusClass: string;
  statusLabel: string;
  onOpen: () => void;
};

export function BillingInvoiceCard({
  bill,
  familyName,
  familyCode,
  periodName,
  paid,
  remaining,
  statusClass,
  statusLabel,
  onOpen,
}: Props) {
  return (
    <article
      className="billing-card billing-invoice-card"
      key={bill.id}
      role="button"
      tabIndex={0}
      aria-label="Lihat detail tagihan"
      onClick={onOpen}
      onKeyDown={event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="billing-card-head">
        <div className="billing-invoice-family">
          <span className="billing-family-avatar">
            {familyName.trim().split(/\s+/).slice(0, 2).map(value => value[0]).join("").toUpperCase()}
          </span>
          <div>
            <b>{familyName}</b>
            <small>{familyCode} · {periodName}</small>
          </div>
        </div>
        <span className={"status-pill " + statusClass}>{statusLabel}</span>
        <span className="billing-invoice-open" aria-hidden="true"><span className="billing-invoice-chevron">›</span></span>
      </div>
      <div className="billing-card-grid billing-invoice-grid">
        <div><small>Nominal Tagihan</small><b>{bill.nominal_tagihan.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })}</b></div>
        <div><small>Terbayar</small><b className="payment-paid-text">{paid.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })}</b></div>
        <div><small>Sisa Tagihan</small><b className={remaining > 0 ? "payment-unpaid-text" : ""}>{remaining.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })}</b></div>
      </div>
    </article>
  );
}
