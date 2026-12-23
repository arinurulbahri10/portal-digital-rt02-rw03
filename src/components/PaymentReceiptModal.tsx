import { BadgeCheck, CalendarDays, Download, FileText, Hash, MessageCircle, ReceiptText, UsersRound, WalletCards, X } from "lucide-react";
import type { Receipt } from "../types";

type PaymentReceiptModalProps = {
  receipt: Receipt | null;
  open: boolean;
  onClose: () => void;
  formatMoney: (amount: number) => string;
  formatDate: (date: string) => string;
  onDownload: () => void;
  onShare: () => void;
};

export function PaymentReceiptModal({
  receipt,
  open,
  onClose,
  formatMoney,
  formatDate,
  onDownload,
  onShare,
}: PaymentReceiptModalProps) {
  if (!receipt || !open) return null;

  const items = receipt.items?.length
    ? receipt.items
    : [{
        name: receipt.period,
        amount: receipt.amount,
        billTotal: receipt.billTotal,
        remaining: receipt.remaining,
        status: receipt.billStatus,
      }];
  const isPaid = /^lunas$/i.test(receipt.billStatus.trim());
  const isPartial = /sebagian|parsial/i.test(receipt.billStatus);
  const billStatusClass = isPaid ? "is-paid" : isPartial ? "is-partial" : "is-unpaid";

  return (
    <div className="receipt-modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="receipt-modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
        onClick={event => event.stopPropagation()}
      >
        <div className="receipt-modal-heading">
          <div>
            <span>Bukti transaksi tersimpan</span>
            <h3 id="receipt-modal-title">Kwitansi Digital</h3>
          </div>
          <button type="button" className="receipt-modal-close" aria-label="Tutup kwitansi" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="receipt-modal-status">
          <span className="receipt-modal-status-icon"><ReceiptText size={19} /></span>
          <div>
            <b>{receipt.family}</b>
            <small>{receipt.number} · {formatDate(receipt.date)}</small>
          </div>
          <span className="receipt-recorded"><BadgeCheck size={13} /> {receipt.status}</span>
        </div>

        <article className="receipt-paper receipt-export-card" id="payment-receipt-card">
          <header className="receipt-head">
            <b>PORTAL DIGITAL RT 02 RW 03</b>
            <span>BUKTI PEMBAYARAN IURAN</span>
            <small>Kelurahan Pabuaran · Kecamatan Cibinong · Kabupaten Bogor</small>
          </header>

          <section className="receipt-export-hero">
            <span>TOTAL DIBAYARKAN</span>
            <strong>{formatMoney(receipt.amount)}</strong>
            <b className={`receipt-bill-status ${billStatusClass}`}>{receipt.billStatus}</b>
          </section>

          <section className="receipt-meta">
            <span><FileText size={13} /> Nomor Kwitansi</span><b>{receipt.number}</b>
            <span><CalendarDays size={13} /> Tanggal</span><b>{formatDate(receipt.date)}</b>
            <span><UsersRound size={13} /> Kepala Keluarga</span><b>{receipt.family}</b>
            <span><Hash size={13} /> Kode KK</span><b>{receipt.code}</b>
            <span><WalletCards size={13} /> Metode Pembayaran</span><b>{receipt.method.toUpperCase()}</b>
          </section>

          <section className="receipt-itemized-list">
            <b className="receipt-itemized-title">Rincian Pembayaran</b>
            {items.map((item, index) => (
              <div className="receipt-item-row" key={index}>
                <div className="receipt-item-heading">
                  <b>{item.name}</b>
                  <span className={`receipt-bill-status ${item.remaining <= 0 ? "is-paid" : "is-partial"}`}>{item.status}</span>
                </div>
                <div className="receipt-item-values">
                  <span>Tagihan <b>{formatMoney(item.billTotal)}</b></span>
                  <span>Dibayar <b>{formatMoney(item.amount)}</b></span>
                  <span>Sisa <b>{formatMoney(item.remaining)}</b></span>
                </div>
              </div>
            ))}
          </section>

          {items.length > 1 && (
            <section className="receipt-export-totals">
              <div><span>Total kewajiban</span><b>{formatMoney(receipt.billTotal)}</b></div>
              <div><span>Total dibayarkan</span><b>{formatMoney(receipt.amount)}</b></div>
              <div><span>Sisa tagihan</span><b>{formatMoney(receipt.remaining)}</b></div>
            </section>
          )}

          <footer className="receipt-export-footer">
            Kwitansi ini merupakan bukti pembayaran yang telah tercatat. Terima kasih atas partisipasi dan kontribusi Anda.
          </footer>
        </article>

        <div className="receipt-modal-actions">
          <button type="button" className="receipt-download-action" onClick={onDownload}>
            <Download size={17} /> Unduh PNG
          </button>
          <button type="button" className="receipt-whatsapp-action" onClick={onShare}>
            <MessageCircle size={17} /> Bagikan WhatsApp
          </button>
        </div>
      </section>
    </div>
  );
}
