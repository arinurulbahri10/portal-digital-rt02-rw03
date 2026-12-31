import { X } from "lucide-react";
import type { Cash } from "../types";
import type { CashPaymentInfo } from "../utils/cashPaymentInfo";
import { dateID, money } from "../utils/format";
import { TransactionTypeIcon } from "./TransactionTypeIcon";

type CashDetailModalProps = {
  cash: Cash | null;
  categoryName: string;
  paymentInfo: CashPaymentInfo | null;
  onClose: () => void;
};

export function CashDetailModal({ cash, categoryName, paymentInfo, onClose }: CashDetailModalProps) {
  if (!cash) return null;
  const openingBalance = cash.jenis_transaksi === "saldo_awal";
  const expense = cash.jenis_transaksi === "pengeluaran";
  const transactionLabel = openingBalance ? "Saldo Awal" : expense ? "Pengeluaran" : "Pemasukan";
  const displayAmount = paymentInfo
    ? paymentInfo.details.reduce((total, detail) => total + (Number(detail.amount) || 0), 0)
    : Number(cash.nominal) || 0;

  return (
    <div className="cash-detail-backdrop" role="presentation" onClick={onClose}>
      <section className="cash-detail-sheet" role="dialog" aria-modal="true" aria-labelledby="cash-detail-title" onClick={event => event.stopPropagation()}>
        <div className="cash-detail-handle"/>
        <div className="cash-detail-heading">
          <div><span>Mutasi Buku Kas</span><h3 id="cash-detail-title">Detail Transaksi</h3></div>
          <button type="button" className="cash-detail-close" aria-label="Tutup detail" onClick={onClose}><X size={19}/></button>
        </div>
        <div className="cash-detail-amount-block">
          <TransactionTypeIcon type={openingBalance ? "saldo_awal" : expense ? "pengeluaran" : "pemasukan"} size="lg"/>
          <strong className={openingBalance ? "" : expense ? "finance-expense" : "finance-income"}>{expense ? "− " : "+ "}{money(displayAmount)}</strong>
          <span className={`status-pill ${/belum|batal|gagal/i.test(cash.status_transaksi) ? "payment-unpaid" : "payment-paid"}`}>{cash.status_transaksi}</span>
          <small>{transactionLabel}</small>
        </div>
        <div className="cash-detail-rows">
          <div><span>Kategori dana</span><b>{categoryName}</b></div>
          <div><span>Tanggal transaksi</span><b>{dateID(cash.tanggal_transaksi)}</b></div>
          <div><span>Metode pembayaran</span><b>{cash.metode_pembayaran || "—"}</b></div>
          <div><span>Jenis transaksi</span><b>{transactionLabel}</b></div>
          {paymentInfo && <>
            <div><span>Kepala keluarga</span><b>{paymentInfo.family.nama_kepala_keluarga}</b></div>
            <div><span>Kode KK</span><b>{paymentInfo.family.kode_kk}</b></div>
            <div className="cash-detail-payment-items">
              <span>Rincian iuran ({paymentInfo.details.length})</span>
              <div>{paymentInfo.details.map((detail, index) => <div className="cash-detail-payment-item" key={index}><b>{detail.label}</b><strong>{money(detail.amount)}</strong></div>)}</div>
            </div>
            <div><span>Nomor kwitansi</span><b>{paymentInfo.receipt || "—"}</b></div>
          </>}
          {!paymentInfo && <div><span>Keterangan</span><b className="cash-detail-description">{cash.keterangan || "Tanpa keterangan"}</b></div>}
        </div>
        <button type="button" className="cash-detail-done" onClick={onClose}>Tutup</button>
      </section>
    </div>
  );
}
