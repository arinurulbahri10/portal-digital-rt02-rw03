import { ChevronRight } from "lucide-react";
import type { Bill } from "../types";
import { money } from "../utils/format";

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
        <span className="billing-invoice-open" aria-hidden="true"><ChevronRight size={16}/></span>
      </div>
      <div className="billing-card-grid billing-invoice-grid">
        <div><small>Nominal Tagihan</small><b>{money(bill.nominal_tagihan)}</b></div>
        <div><small>Terbayar</small><b className="payment-paid-text">{money(paid)}</b></div>
        <div><small>Sisa Tagihan</small><b className={remaining > 0 ? "payment-unpaid-text" : ""}>{money(remaining)}</b></div>
      </div>
    </article>
  );
}
