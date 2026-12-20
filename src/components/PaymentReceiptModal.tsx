import { BadgeCheck, CalendarDays, Coins, Download, FileText, Hash, MessageCircle, ReceiptText, UsersRound, WalletCards, X } from "lucide-react";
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

  return (
    <div className="receipt-modal-backdrop" role="presentation" onClick={()=>onClose()}><section className="receipt-modal-sheet" role="dialog" aria-modal="true" aria-labelledby="receipt-modal-title" onClick={e=>e.stopPropagation()}><div className="receipt-modal-heading"><div><span>Bukti transaksi tersimpan</span><h3 id="receipt-modal-title">Kwitansi Digital</h3></div><button type="button" className="receipt-modal-close" aria-label="Tutup kwitansi" onClick={()=>onClose()}><X size={20}/></button></div><div className="receipt-modal-status"><span className="receipt-modal-status-icon"><ReceiptText size={19}/></span><div><b>{receipt.family}</b><small>{receipt.number} · {formatDate(receipt.date)}</small></div><span className="receipt-recorded"><BadgeCheck size={13}/> Tercatat</span></div><div className="receipt-paper"><div className="receipt-head"><b>PORTAL DIGITAL RT 02 RW 03</b><span>BUKTI PEMBAYARAN IURAN</span><small>Kelurahan Pabuaran · Kecamatan Cibinong · Kabupaten Bogor</small></div><div className="receipt-meta"><span><FileText size={13}/> Nomor Kwitansi</span><b>{receipt.number}</b><span><CalendarDays size={13}/> Tanggal</span><b>{formatDate(receipt.date)}</b><span><UsersRound size={13}/> Kepala Keluarga</span><b>{receipt.family}</b><span><Hash size={13}/> Kode KK</span><b>{receipt.code}</b><span><WalletCards size={13}/> Metode</span><b>{receipt.method.toUpperCase()}</b><span><BadgeCheck size={13}/> Status Tagihan</span><b className={`receipt-bill-status ${/^lunas$/i.test(receipt.billStatus.trim())?"is-paid":/sebagian|parsial/i.test(receipt.billStatus)?"is-partial":"is-unpaid"}`}>{receipt.billStatus}</b><span><Coins size={13}/> Sisa Tagihan</span><b>{formatMoney(receipt.remaining)}</b></div><div className="receipt-itemized-list"><b>Rincian Tagihan</b>{(receipt.items||[{name:receipt.period,amount:receipt.amount,billTotal:receipt.billTotal,remaining:receipt.remaining,status:receipt.billStatus}]).map((item,index)=><div key={index}><span>{item.name}<small>{item.status}</small></span><b>{formatMoney(item.amount)}</b></div>)}</div><div className="receipt-total"><span>TOTAL DIBAYARKAN</span><b>{formatMoney(receipt.amount)}</b></div><p><b>Kwitansi ini merupakan bukti pembayaran yang telah tercatat.</b> Status tagihan menunjukkan posisi kewajiban setelah transaksi ini. Terima kasih atas partisipasi dan kontribusi Anda.</p></div><div className="receipt-modal-actions"><button type="button" className="receipt-download-action" onClick={onDownload}><Download size={17}/> Unduh PNG</button><button type="button" className="receipt-whatsapp-action" onClick={onShare}><MessageCircle size={17}/> Bagikan WhatsApp</button></div></section></div>
  );
}
