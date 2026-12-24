import { Activity, Download } from "lucide-react";
import { DataTable } from "./DataTable";
import type { Cash, Category, Role } from "../types";
import { canPublishReport } from "../auth/roleAccess";
import { money, dateID, formatOfficialAddress } from "../utils/format";

type ReportSettings = {
  nomor_rt?: string | null;
  nomor_rw?: string | null;
  nama_kelurahan?: string | null;
  nama_kecamatan?: string | null;
  nama_kabupaten_kota?: string | null;
  nama_provinsi?: string | null;
  alamat_sekretariat?: string | null;
};

type ReportOfficer = { id: number | string; jabatan: string; nama_petugas: string };

type Props = {
  role: Role | null;
  reportMonth: string;
  reportMonths: string[];
  reportCash: Cash[];
  reportOpening: number;
  reportIncome: number;
  reportExpense: number;
  reportClosing: number;
  settings: ReportSettings | null;
  officers: ReportOfficer[];
  categories: Category[];
  cashDisplayDescription: (item: Cash) => string;
  onMonthChange: (value: string) => void;
  onExportPdf: () => void;
};

export function FinancialReportPage({
  role, reportMonth, reportMonths, reportCash, reportOpening, reportIncome, reportExpense,
  reportClosing, settings, officers, categories, cashDisplayDescription, onMonthChange, onExportPdf,
}: Props) {
  const categoryName = (id: number) => categories.find(category => category.id === id)?.nama_kategori || "—";
  const incomeRows = reportCash.filter(item => item.jenis_transaksi === "pemasukan");
  const expenseRows = reportCash.filter(item => item.jenis_transaksi === "pengeluaran");

  return <section className="panel report-document">
    <div className="panel-heading no-print report-page-heading page-standard-heading"><div className="report-heading-title"><span className="report-heading-icon"><Activity size={20}/></span><div><h3>Laporan Keuangan RT</h3><p>Ringkasan dan rincian mutasi kas yang tercatat.</p></div></div><div className="report-actions"><select aria-label="Pilih periode laporan" value={reportMonth} onChange={event => onMonthChange(event.target.value)}><option value="semua">Semua Periode</option>{reportMonths.map(month => <option key={month} value={month}>{new Date(month+"-01T00:00:00").toLocaleDateString("id-ID",{month:"long",year:"numeric"})}</option>)}</select>{canPublishReport(role) && <button className="secondary-button report-pdf-button" onClick={onExportPdf}><Download size={15}/> Unduh / Bagikan PDF</button>}</div></div>
    <header className="official-letterhead"><div className="letterhead-mark">RT</div><div><h2>RUKUN TETANGGA {settings?.nomor_rt||"02"} · RUKUN WARGA {settings?.nomor_rw||"03"}</h2><h3>Kelurahan {settings?.nama_kelurahan||"Pabuaran"} · Kecamatan {settings?.nama_kecamatan||"Cibinong"}</h3><p>Kabupaten {settings?.nama_kabupaten_kota||"Bogor"} · Provinsi {settings?.nama_provinsi||"Jawa Barat"}</p><small>Alamat Sekretariat: {formatOfficialAddress(settings?.alamat_sekretariat||"",settings?.nomor_rt||"02",settings?.nomor_rw||"03")}</small></div></header>
    <div className="report-title"><h2>LAPORAN KEUANGAN</h2><p>RT {settings?.nomor_rt||"02"} / RW {settings?.nomor_rw||"03"} · {reportMonth==="semua"?"Seluruh Periode Pencatatan":new Date(reportMonth+"-01T00:00:00").toLocaleDateString("id-ID",{month:"long",year:"numeric"})}</p><small>Tanggal cetak: {new Date().toLocaleDateString("id-ID",{day:"2-digit",month:"long",year:"numeric"})}</small></div>
    <div className="report-grid report-summary-grid"><div><span>Saldo Awal</span><b>{money(reportOpening)}</b></div><div className="report-income-card"><span>Total Pemasukan</span><b>{money(reportIncome)}</b></div><div className="report-expense-card"><span>Total Pengeluaran</span><b>{money(reportExpense)}</b></div><div className="report-balance-card"><span>Saldo Akhir</span><b>{money(reportClosing)}</b></div></div>
    <h3 className="report-section-title">Rincian Pemasukan</h3><div className="desktop-record-table"><DataTable headers={["Tanggal","Keterangan","Kategori","Jumlah"]} rows={incomeRows.map(item=><tr key={item.id}><td>{dateID(item.tanggal_transaksi)}</td><td>{cashDisplayDescription(item)}</td><td>{categoryName(item.kategori_id)}</td><td className="income-text">{money(item.nominal)}</td></tr>)}/></div><div className="report-mobile-list">{incomeRows.length===0?<p className="muted small">Tidak ada pemasukan pada periode ini.</p>:incomeRows.map(item=><article className="report-mobile-row" key={item.id}><div><b>{cashDisplayDescription(item)}</b><small>{dateID(item.tanggal_transaksi)} · {categoryName(item.kategori_id)}</small></div><strong className="income-text">{money(item.nominal)}</strong></article>)}</div>
    <h3 className="report-section-title">Rincian Pengeluaran</h3><div className="desktop-record-table"><DataTable headers={["Tanggal","Keterangan","Kategori","Jumlah"]} rows={expenseRows.map(item=><tr key={item.id}><td>{dateID(item.tanggal_transaksi)}</td><td>{cashDisplayDescription(item)}</td><td>{categoryName(item.kategori_id)}</td><td className="negative">{money(item.nominal)}</td></tr>)}/></div><div className="report-mobile-list">{expenseRows.length===0?<p className="muted small">Tidak ada pengeluaran pada periode ini.</p>:expenseRows.map(item=><article className="report-mobile-row" key={item.id}><div><b>{cashDisplayDescription(item)}</b><small>{dateID(item.tanggal_transaksi)} · {categoryName(item.kategori_id)}</small></div><strong className="negative">{money(item.nominal)}</strong></article>)}</div>
    <div className="report-recap"><h3>Rekapitulasi Keuangan</h3><div><span>Saldo Awal</span><b>{money(reportOpening)}</b></div><div><span>Total Pemasukan</span><b className="income-text">{money(reportIncome)}</b></div><div><span>Total Pengeluaran</span><b className="negative">{money(reportExpense)}</b></div><div className="report-final-balance"><span>Saldo Akhir</span><b>{money(reportClosing)}</b></div></div>
    <p className="report-note">Saldo akhir merupakan saldo awal ditambah total pemasukan dan dikurangi total pengeluaran. Seluruh rincian diambil dari Buku Kas dengan status transaksi tercatat.</p>
    <div className="report-signatures"><div><span>Mengetahui,</span><b>Ketua RT {settings?.nomor_rt||"02"}</b><i>{officers.find(officer=>officer.jabatan==="Ketua RT")?.nama_petugas||"____________________"}</i></div><div><span>Bendahara,</span><b>RT {settings?.nomor_rt||"02"} / RW {settings?.nomor_rw||"03"}</b><i>{officers.find(officer=>officer.jabatan==="Bendahara")?.nama_petugas||"____________________"}</i></div></div>
    <p className="muted small no-print report-source-note">Data laporan ditarik langsung dari Supabase. Nilai saldo akhir mengikuti akumulasi transaksi tercatat hingga periode yang dipilih.</p>
  </section>;
}
