import { CheckCircle2 } from "lucide-react";
import type { FormEvent } from "react";
import type { Category, Role } from "../types";

export type CashEntryFormValues = {
  categoryId: string;
  amount: string;
  date: string;
  method: string;
  note: string;
};

type Props = {
  open: boolean;
  value: CashEntryFormValues;
  categories: Category[];
  role: Role | null;
  onChange: (value: CashEntryFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
};

export function CashEntryForm({ open, value, categories, role, onChange, onSubmit }: Props) {
  if (!open) return null;

  return (
    <section className="panel cash-entry-panel">
      <div className="panel-heading"><div><h3>Catat Transaksi Kas</h3><p>Gunakan kategori yang sudah ditetapkan Super Admin.</p></div></div>
      <form className="data-form cash-entry-form" onSubmit={onSubmit}>
        <label className="cash-entry-field cash-entry-field--category"><span>Kategori <i className="required-indicator">*</i></span><select required value={value.categoryId} onChange={event => onChange({ ...value, categoryId: event.target.value })}><option value="">Pilih kategori</option>{categories.filter(category => category.aktif && (category.jenis_transaksi !== "saldo_awal" || role === "super_admin")).map(category => <option key={category.id} value={category.id}>{category.nama_kategori}</option>)}</select></label>
        <label className="cash-entry-field cash-entry-field--amount"><span>Nominal <i className="required-indicator">*</i></span><input required type="number" min="1" value={value.amount} onChange={event => onChange({ ...value, amount: event.target.value })}/></label>
        <label className="cash-entry-field cash-entry-field--date"><span>Tanggal <i className="required-indicator">*</i></span><input required type="date" value={value.date} onChange={event => onChange({ ...value, date: event.target.value })}/></label>
        <label className="cash-entry-field cash-entry-field--method">Metode<select value={value.method} onChange={event => onChange({ ...value, method: event.target.value })}><option value="tunai">Tunai</option><option value="qris">QRIS</option><option value="transfer">Transfer</option></select></label>
        <label className="wide cash-entry-field cash-entry-field--note"><span>Keterangan <i className="required-indicator">*</i></span><input required value={value.note} onChange={event => onChange({ ...value, note: event.target.value })}/></label>
        <div className="form-actions"><button className="primary-small" type="submit"><CheckCircle2 size={15}/> Simpan Transaksi</button></div>
      </form>
    </section>
  );
}
