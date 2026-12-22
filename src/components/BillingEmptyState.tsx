import { ReceiptText } from "lucide-react";

type Props = {
  hasBills: boolean;
  onReset: () => void;
};

export function BillingEmptyState({ hasBills, onReset }: Props) {
  return (
    <div className="empty-state billing-empty-state">
      <span className="billing-empty-icon"><ReceiptText size={28}/></span>
      <b>{hasBills ? "Tagihan Tidak Ditemukan" : "Belum Ada Tagihan"}</b>
      <span>{hasBills ? "Tidak ada tagihan yang cocok dengan pencarian atau filter status." : "Tagihan belum tersedia untuk periode yang dipilih. Periksa periode iuran atau buat periode baru."}</span>
      {hasBills ? <button type="button" className="secondary-button" onClick={onReset}>Reset Pencarian & Filter</button> : null}
    </div>
  );
}
