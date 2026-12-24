import { Activity, ChevronRight } from "lucide-react";
import type { Cash, Role } from "../types";
import { canViewModule } from "../utils/roleAccess";
import { dateID, money } from "../utils/format";
import { TransactionTypeIcon } from "./TransactionTypeIcon";

type DashboardActivityAndShortcutsProps = {
  role: Role | null;
  cash: Cash[];
  cashDisplayDescription: (item: Cash) => string;
  onViewCash: () => void;
  onNavigate: (target: string) => void;
};

export function DashboardActivityAndShortcuts({
  role,
  cash,
  cashDisplayDescription,
  onViewCash,
  onNavigate,
}: DashboardActivityAndShortcutsProps) {
  const recentCash = cash.slice(0, 6);
  const quickLinks = [["Data Keluarga", "Data Keluarga"], ["Pembayaran", "Pembayaran"], ["Buat Tagihan", "Iuran & Tagihan"], ["Lihat Laporan", "Laporan"]] as const;

  return (
    <section className="lower-grid">
      <article className="panel">
        <div className="panel-heading">
          <div><h3>Aktivitas Keuangan</h3><p>Transaksi terakhir</p></div>
          {canViewModule(role, "Buku Kas") && <button className="text-button" onClick={onViewCash}>Buka Buku Kas <ChevronRight size={13}/></button>}
        </div>
        {recentCash.length === 0
          ? <div className="empty-state"><Activity size={25}/><b>Belum ada transaksi</b><span>Transaksi kas akan tampil di sini.</span></div>
          : <div className="desktop-activity-list">{recentCash.map(item => {
              const isIncome = item.jenis_transaksi === "pemasukan";
              return <div className="desktop-activity-item" key={item.id}>
                <TransactionTypeIcon type={isIncome ? "pemasukan" : "pengeluaran"} size="sm"/>
                <div className="desktop-activity-description">
                  <b>{cashDisplayDescription(item)}</b>
                  <span>{dateID(item.tanggal_transaksi)} <i>·</i> {isIncome ? "Pemasukan" : "Pengeluaran"}</span>
                </div>
                <strong className={isIncome ? "amount-income" : "amount-expense"}>{isIncome ? "+" : "−"}{money(item.nominal)}</strong>
              </div>;
            })}</div>}
      </article>
      <article className="panel">
        <div className="panel-heading"><div><h3>Akses Cepat</h3><p>Operasional pengurus</p></div></div>
        <div className="quick-links">
          {quickLinks.filter(([, target]) => canViewModule(role, target)).map(([label, target]) =>
            <button key={label} onClick={() => onNavigate(target)}><span>{label}</span><span>↗</span></button>
          )}
        </div>
      </article>
    </section>
  );
}
