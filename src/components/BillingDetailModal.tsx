import { BadgeCheck, CalendarDays, Clock3, Coins, Download, MessageCircle, ReceiptText, WalletCards, X } from "lucide-react";
import type { Bill, Family, Period, Payment } from "../types";
import { dateID, money } from "../utils/format";

type Props = {
  bill: Bill | null;
  period: Period | undefined;
  family: Family | undefined;
  paid: number;
  remaining: number;
  status: string;
  history: Payment[];
  onClose: () => void;
  onDownloadReceipt: (payment: Payment) => void;
};

export function BillingDetailModal({ bill, period, family, paid, remaining, status, history, onClose, onDownloadReceipt }: Props) {
  if (!bill) return null;
  const shareBillingDetail = () => {
    const lines = [
      "RINCIAN TAGIHAN IURAN RT 02 RW 03",
      "Kepala Keluarga: " + (family?.nama_kepala_keluarga || "Keluarga"),
      "Kode KK: " + (family?.kode_kk || String(bill.id_kk)),
      "Periode: " + (period?.nama_periode || "—"),
      "Status: " + status,
      "Nominal tagihan: " + money(bill.nominal_tagihan),
      "Total pembayaran: " + money(paid),
      "Sisa tagihan: " + money(remaining),
      "",
      "RIWAYAT PEMBAYARAN",
      ...(history.length ? history.map(payment => dateID(payment.tanggal_bayar) + " · " + (payment.metode_pembayaran || "—") + " · " + money(payment.nominal_bayar) + " · " + (payment.nomor_bukti || "Tanpa nomor bukti")) : ["Belum ada pembayaran tercatat."]),
      "",
      "Informasi ini berasal dari Portal Digital RT 02 RW 03.",
    ].join("\n");
    window.open("https://wa.me/?text=" + encodeURIComponent(lines), "_blank", "noopener,noreferrer");
  };
  return <div className="cash-detail-backdrop billing-detail-backdrop" role="presentation" onClick={onClose}>
    <section className="cash-detail-sheet billing-detail-sheet billing-detail-compact" role="dialog" aria-modal="true" aria-labelledby="billing-detail-title" onClick={event => event.stopPropagation()}>
      <div className="cash-detail-heading billing-detail-topbar"><div><span>Rincian Iuran &amp; Tagihan</span><h3 id="billing-detail-title">Detail Tagihan</h3></div><button type="button" className="cash-detail-close" aria-label="Tutup detail tagihan" onClick={onClose}><X size={19}/></button></div>
      <div className="billing-detail-scroll">
        <div className="billing-detail-person billing-detail-person-compact"><span className="billing-family-avatar">{(family?.nama_kepala_keluarga || "K").trim().split(/\s+/).slice(0,2).map(value => value[0]).join("").toUpperCase()}</span><div><b>{family?.nama_kepala_keluarga || "Keluarga"}</b><small>{family?.kode_kk || "KK " + bill.id_kk} · {period?.nama_periode || "Periode"}</small></div><span className={"status-pill " + (status === "Lunas" ? "payment-paid" : status === "Bayar sebagian" ? "payment-partial" : "payment-unpaid")}>{status}</span></div>
        <div className="billing-detail-total billing-detail-total-blue"><span className="billing-detail-icon"><ReceiptText size={21}/></span><div><small>Total Tagihan</small><strong>{money(bill.nominal_tagihan)}</strong></div></div>
        <div className="cash-detail-rows billing-detail-rows billing-detail-rows-compact">
          <div><span><CalendarDays size={14}/> Periode Iuran</span><b>{period?.nama_periode || "—"}</b></div>
          <div><span><Clock3 size={14}/> Tanggal Jatuh Tempo</span><b>{dateID(bill.tanggal_jatuh_tempo)}</b></div>
          <div><span><Coins size={14}/> Nominal Tagihan</span><b>{money(bill.nominal_tagihan)}</b></div>
          <div><span><WalletCards size={14}/> Total Pembayaran</span><b className="payment-paid-text">{money(paid)}</b></div>
          <div><span><ReceiptText size={14}/> Sisa Tagihan</span><b className={remaining > 0 ? "payment-unpaid-text" : ""}>{money(remaining)}</b></div>
          <div><span><BadgeCheck size={14}/> Status Pembayaran</span><b>{status}</b></div>
        </div>
        <div className="billing-detail-history billing-detail-history-compact"><h4><Clock3 size={15}/> Riwayat Pembayaran ({history.length})</h4>{history.length === 0 ? <p>Belum ada pembayaran tercatat.</p> : history.map(payment => <div className="billing-detail-payment" key={payment.id}><span><b>{dateID(payment.tanggal_bayar)}</b><small>{payment.metode_pembayaran || "—"} · {payment.nomor_bukti || "Tanpa nomor bukti"}</small></span><strong>{money(payment.nominal_bayar)}</strong></div>)}</div>
      </div>
      <div className="billing-detail-footer">{status === "Lunas" && history.length > 0 ? <><button type="button" className="billing-download-receipt" onClick={() => onDownloadReceipt(history[0])}><Download size={16}/> Unduh Kwitansi</button><button type="button" className="billing-share-whatsapp" onClick={shareBillingDetail}><MessageCircle size={16}/> Bagikan WhatsApp</button></> : <button type="button" className="cash-detail-done" onClick={onClose}>Tutup</button>}</div>
    </section>
  </div>;
}
