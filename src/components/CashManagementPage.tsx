import { ArrowLeftRight, ChevronRight, Download, Filter, Plus, Search, Wallet, X } from "lucide-react";
import type { ReactNode, KeyboardEvent, FormEvent } from "react";
import type { Cash, Category, Role } from "../types";
import { dateID, money } from "../utils/format";
import { buildCashCsvRows } from "../utils/exportRows";
import { downloadCSV } from "../utils/downloadCsv";
import { PageHeading } from "./PageHeading";
import { CashEntryForm, type CashEntryFormValues } from "./CashEntryForm";
import { CashCategoryBreakdown } from "./CashCategoryBreakdown";
import { TransactionTypeIcon } from "./TransactionTypeIcon";
import { CashSectionHeader } from "./CashSectionHeader";
import { groupCashTransactions } from "../utils/groupCashTransactions";

type Props = {
  cash: Cash[];
  categories: Category[];
  role: Role | null;
  openingBalanceRecorded: boolean;
  balance: number;
  opening: number;
  totalIncome: number;
  totalExpense: number;
  filteredCash: Cash[];
  cashSearch: string;
  cashTypeFilter: string;
  cashCategoryFilter: string;
  cashFiltersOpen: boolean;
  cashFormOpen: boolean;
  cashForm: CashEntryFormValues;
  selectedCashId: number | null;
  cashDisplayDescription: (item: Cash) => string;
  renderTable: (headers: string[], rows: ReactNode) => ReactNode;
  onCashSearchChange: (value: string) => void;
  onCashTypeFilterChange: (value: string) => void;
  onCashCategoryFilterChange: (value: string) => void;
  onCashFiltersOpenChange: (value: boolean) => void;
  onCashFormOpenChange: (value: boolean) => void;
  onCashFormChange: (value: CashEntryFormValues) => void;
  onCashSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onSelectedCashChange: (value: number | null) => void;
};

export function CashManagementPage(props: Props) {
  const {
    cash, categories, role, openingBalanceRecorded, balance, opening, totalIncome, totalExpense,
    filteredCash, cashSearch, cashTypeFilter, cashCategoryFilter, cashFiltersOpen,
    cashFormOpen, cashForm, cashDisplayDescription, renderTable,
    onCashSearchChange, onCashTypeFilterChange, onCashCategoryFilterChange,
    onCashFiltersOpenChange, onCashFormOpenChange, onCashFormChange, onCashSubmit,
    onSelectedCashChange,
  } = props;

  const exportCashCSV = () => downloadCSV("buku-kas-rt-02-rw-03.csv", buildCashCsvRows(cash, categories));
  const groupedFilteredCash = groupCashTransactions(filteredCash);

  return (
    <div className="cash-page-layout">
      <PageHeading icon={Wallet} title="Buku Kas" description="Catatan pemasukan dan pengeluaran kas RT"/>
      <section className="cash-overview">
        <article className="cash-balance-feature">
          <div className="cash-balance-copy"><span>Saldo Akhir</span><strong>{money(balance)}</strong><small>Saldo kas tersedia</small></div>
          <div className="cash-balance-icon"><Wallet size={29}/></div>
        </article>
        <div className="cash-mini-stats">
          <article className="cash-mini-stat cash-opening"><span className="cash-mini-icon"><Wallet size={19}/></span><span className="cash-mini-label">Saldo Awal</span><b data-amount-length={money(opening).length}>{money(opening)}</b></article>
          <article className="cash-mini-stat cash-income"><span className="cash-mini-icon"><TransactionTypeIcon type="pemasukan" size="sm"/></span><span className="cash-mini-label">Pemasukan</span><b data-amount-length={money(totalIncome).length}>{money(totalIncome)}</b></article>
          <article className="cash-mini-stat cash-expense"><span className="cash-mini-icon"><TransactionTypeIcon type="pengeluaran" size="sm"/></span><span className="cash-mini-label">Pengeluaran</span><b data-amount-length={money(totalExpense).length}>{money(totalExpense)}</b></article>
        </div>
      </section>
      <button type="button" className={`cash-add-trigger ${cashFormOpen ? "is-open" : ""}`} onClick={() => onCashFormOpenChange(!cashFormOpen)}>
        {cashFormOpen ? <X size={19}/> : <Plus size={20}/>} {cashFormOpen ? "Tutup Form" : "Catat Transaksi"}
      </button>
      <CashEntryForm open={cashFormOpen} value={cashForm} categories={categories} role={role} openingBalanceRecorded={openingBalanceRecorded} onChange={onCashFormChange} onSubmit={onCashSubmit}/>
      <CashCategoryBreakdown cash={cash} categories={categories}/>
      <section className="panel cash-ledger-panel">
        <div className="cash-ledger-heading">
          <CashSectionHeader icon={<ArrowLeftRight size={22} strokeWidth={1.9} />} title="Mutasi Buku Kas" subtitle={`Menampilkan ${groupedFilteredCash.length} dari ${groupCashTransactions(cash).length} transaksi.`} />
          <button type="button" className="secondary-button cash-export-button" onClick={exportCashCSV}><Download size={16} strokeWidth={1.9} /><span>Ekspor</span></button>
        </div>
        <div className="cash-ledger-filter-toolbar">
          <div className="cash-ledger-search-row">
            <div className="cash-ledger-search-box"><Search size={16} /><input value={cashSearch} onChange={event => onCashSearchChange(event.target.value)} placeholder="Cari transaksi..." /></div>
            <button type="button" className={`cash-ledger-filter-toggle ${cashFiltersOpen ? "is-active" : ""}`} aria-label="Tampilkan filter transaksi" aria-expanded={cashFiltersOpen} onClick={() => onCashFiltersOpenChange(!cashFiltersOpen)}><Filter size={17} /></button>
          </div>
          {cashFiltersOpen && <div className="cash-ledger-filter-fields">
            <select aria-label="Filter jenis transaksi" value={cashTypeFilter} onChange={event => { onCashTypeFilterChange(event.target.value); onCashCategoryFilterChange("semua"); }}>
              <option value="semua">Semua jenis</option><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option><option value="saldo_awal">Saldo Awal</option>
            </select>
            <select aria-label="Filter kategori transaksi" value={cashCategoryFilter} onChange={event => onCashCategoryFilterChange(event.target.value)}>
              <option value="semua">Semua kategori</option>
              {categories.filter(category => cashTypeFilter === "semua" || category.jenis_transaksi === cashTypeFilter).map(category => <option key={category.id} value={String(category.id)}>{category.nama_kategori}</option>)}
            </select>
          </div>}
        </div>
        <div className="desktop-record-table">
          {renderTable(["Tanggal","Kategori","Jenis","Keterangan","Nominal","Status"], groupedFilteredCash.map(({ item, nominal, key }) => {
            const openingBalance = item.jenis_transaksi === "saldo_awal";
            const expense = item.jenis_transaksi === "pengeluaran";
            const typeLabel = openingBalance ? "Saldo Awal" : expense ? "Pengeluaran" : "Pemasukan";
            const amountClass = openingBalance ? "" : expense ? "finance-expense" : "finance-income";
            return <tr key={key}>
              <td>{dateID(item.tanggal_transaksi)}</td><td>{categories.find(category => category.id === item.kategori_id)?.nama_kategori || "—"}</td>
              <td><span className={amountClass}>{typeLabel}</span></td>
              <td>{cashDisplayDescription(item)}</td>
              <td className={amountClass}>{expense ? "− " : "+ "}{money(nominal)}</td>
              <td><span className={`status-pill ${/belum|batal|gagal/i.test(item.status_transaksi) ? "payment-unpaid" : /lunas|selesai|tercatat/i.test(item.status_transaksi) ? "payment-paid" : ""}`}>{item.status_transaksi}</span></td>
            </tr>;
          }))}
        </div>
        <div className="mobile-record-list cash-mobile-list">
          {filteredCash.length === 0 ? <p className="muted small">Tidak ada transaksi yang cocok dengan pencarian atau filter.</p> : groupedFilteredCash.map(({ item, nominal, key }) => {
            const openingBalance = item.jenis_transaksi === "saldo_awal";
            const expense = item.jenis_transaksi === "pengeluaran";
            const typeLabel = openingBalance ? "Saldo Awal" : expense ? "Pengeluaran" : "Pemasukan";
            const amountClass = openingBalance ? "" : expense ? "finance-expense" : "finance-income";
            return <article className="mobile-record-card cash-mobile-card" key={key} role="button" tabIndex={0}
              aria-label={`Lihat detail transaksi ${categories.find(category => category.id === item.kategori_id)?.nama_kategori || typeLabel}, ${money(nominal)}`}
              onClick={() => onSelectedCashChange(item.id)}
              onKeyDown={(event: KeyboardEvent<HTMLElement>) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelectedCashChange(item.id); } }}>
              <TransactionTypeIcon type={openingBalance ? "saldo_awal" : expense ? "pengeluaran" : "pemasukan"} size="sm"/>
              <div className="cash-record-content">
                <div className="mobile-record-head"><b>{categories.find(category => category.id === item.kategori_id)?.nama_kategori || typeLabel}</b><span className={`status-pill ${/belum|batal|gagal/i.test(item.status_transaksi) ? "payment-unpaid" : /lunas|selesai|tercatat/i.test(item.status_transaksi) ? "payment-paid" : ""}`}>{item.status_transaksi}</span></div>
                <small>{dateID(item.tanggal_transaksi)} · {item.metode_pembayaran || "—"} · {typeLabel}</small>
                <p className="mobile-record-description">{cashDisplayDescription(item)}</p>
              </div>
              <b className={`cash-record-amount ${amountClass}`}>{expense ? "− " : "+ "}{money(nominal)}</b>
              <span className="cash-card-open-hint"><ChevronRight size={15}/></span>
            </article>;
          })}
        </div>
      </section>
    </div>
  );
}
