import { Banknote, CalendarDays, Check, CheckCircle2, FileText, Tags, Wallet } from "lucide-react";
import { TransactionTypeIcon } from "./TransactionTypeIcon";
import type { FormEvent } from "react";
import type { Category, Role } from "../types";

export type CashEntryFormValues = {
  transactionType: "pemasukan" | "pengeluaran" | "saldo_awal";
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
  openingBalanceRecorded: boolean;
  onChange: (value: CashEntryFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
};

export function CashEntryForm({ open, value, categories, role, openingBalanceRecorded, onChange, onSubmit }: Props) {
  if (!open) return null;

  const incomeMode = value.transactionType === "pemasukan" || value.transactionType === "saldo_awal";
  const availableCategories = categories.filter(category =>
    category.aktif &&
    (
      (incomeMode && (category.jenis_transaksi === "pemasukan" ||
        (category.jenis_transaksi === "saldo_awal" && role === "super_admin"))) ||
      (!incomeMode && category.jenis_transaksi === "pengeluaran")
    ) &&
    (category.jenis_transaksi !== "saldo_awal" || (role === "super_admin" && !openingBalanceRecorded))
  );

  const handleCategoryChange = (categoryId: string) => {
    const selectedCategory = categories.find(category => String(category.id) === categoryId);
    onChange({
      ...value,
      categoryId,
      transactionType: selectedCategory?.jenis_transaksi === "saldo_awal"
        ? "saldo_awal"
        : value.transactionType === "saldo_awal"
          ? "pemasukan"
          : value.transactionType,
    });
  };

  const incomeSelected = value.transactionType === "pemasukan" || value.transactionType === "saldo_awal";

  return (
    <section className="panel cash-entry-panel">
      <div className="cash-entry-heading"><span className="cash-entry-title-icon"><Wallet size={22}/></span><div className="cash-entry-title-copy"><h3>Catat Transaksi Kas</h3><p>Masukkan transaksi kas RT.</p></div></div>
      <form className="data-form cash-entry-form portal-form-system" onSubmit={onSubmit}>
        <div className="cash-entry-type-picker" role="group" aria-label="Jenis transaksi">
          <button type="button" className={`cash-entry-type-card is-income ${incomeSelected ? "is-selected" : ""}`} aria-pressed={incomeSelected} onClick={() => onChange({ ...value, transactionType: "pemasukan", categoryId: "" })}>
            <span className="cash-entry-type-icon"><TransactionTypeIcon type="pemasukan" size="sm"/></span>
            <span className="cash-entry-type-copy"><strong>Pemasukan</strong></span>{incomeSelected && <Check className="cash-entry-type-check" size={17} aria-hidden="true"/>}
          </button>
          <button type="button" className={`cash-entry-type-card is-expense ${value.transactionType === "pengeluaran" ? "is-selected" : ""}`} aria-pressed={value.transactionType === "pengeluaran"} onClick={() => onChange({ ...value, transactionType: "pengeluaran", categoryId: "" })}>
            <span className="cash-entry-type-icon"><TransactionTypeIcon type="pengeluaran" size="sm"/></span>
            <span className="cash-entry-type-copy"><strong>Pengeluaran</strong></span>{value.transactionType === "pengeluaran" && <Check className="cash-entry-type-check" size={17} aria-hidden="true"/>}
          </button>
        </div>
        {openingBalanceRecorded && role === "super_admin" && <p className="muted small" role="status">Saldo Awal resmi sudah dicatat. Pencatatan hanya dapat dilakukan satu kali.</p>}
        <label className="cash-entry-field cash-entry-field--category"><span className="cash-entry-field-label">Kategori <i className="required-indicator">*</i></span><span className="cash-entry-field-control"><Tags size={18}/><select required value={value.categoryId} onChange={event => handleCategoryChange(event.target.value)}><option value="">Pilih kategori</option>{availableCategories.map(category => <option key={category.id} value={category.id}>{category.jenis_transaksi === "saldo_awal" ? "Saldo Awal" : category.nama_kategori}</option>)}</select></span></label>
        <label className="cash-entry-field cash-entry-field--amount"><span className="cash-entry-field-label">Nominal <i className="required-indicator">*</i></span><span className="cash-entry-field-control"><Banknote size={18}/><input required type="number" min="1" value={value.amount} onChange={event => onChange({ ...value, amount: event.target.value })}/></span></label>
        <label className="cash-entry-field cash-entry-field--date"><span className="cash-entry-field-label">Tanggal <i className="required-indicator">*</i></span><span className="cash-entry-field-control"><CalendarDays size={18}/><input required type="date" value={value.date} onChange={event => onChange({ ...value, date: event.target.value })}/></span></label>
        <label className="cash-entry-field cash-entry-field--method"><span className="cash-entry-field-label">Metode</span><span className="cash-entry-field-control"><Wallet size={18}/><select value={value.method} onChange={event => onChange({ ...value, method: event.target.value })}><option value="tunai">Tunai</option><option value="qris">QRIS</option><option value="transfer">Transfer</option></select></span></label>
        <label className="wide cash-entry-field cash-entry-field--note"><span className="cash-entry-field-label">Keterangan <i className="required-indicator">*</i></span><span className="cash-entry-field-control"><FileText size={18}/><input required value={value.note} onChange={event => onChange({ ...value, note: event.target.value })}/></span></label>
        <div className="form-actions"><button className="primary-small" type="submit"><CheckCircle2 size={15}/> Simpan Transaksi</button></div>
      </form>
    </section>
  );
}
