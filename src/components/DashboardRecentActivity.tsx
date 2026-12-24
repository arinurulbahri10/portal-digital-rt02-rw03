import type { Cash, Role } from "../types";
import { canViewModule } from "../utils/roleAccess";
import { money, dateID } from "../utils/format";
import { TransactionTypeIcon } from "./TransactionTypeIcon";

type DashboardRecentActivityProps = {
  role: Role | null;
  cash: Cash[];
  cashDisplayDescription: (item: Cash) => string;
  onViewAll: () => void;
};

export function DashboardRecentActivity({ role, cash, cashDisplayDescription, onViewAll }: DashboardRecentActivityProps) {
  if (!canViewModule(role, "Buku Kas")) return null;
  return (
    <section className="panel finance-activity">
      <div className="finance-section-head">
        <div><h3>Aktivitas terbaru</h3><p>Transaksi kas terakhir</p></div>
        <button className="text-button" onClick={onViewAll}>Lihat semua</button>
      </div>
      {cash.slice(0, 4).map(item => (
        <div className="finance-activity-row" key={item.id}>
          <TransactionTypeIcon type={item.jenis_transaksi === "pengeluaran" ? "pengeluaran" : "pemasukan"} size="sm" />
          <div><b>{cashDisplayDescription(item)}</b><small>{dateID(item.tanggal_transaksi)}</small></div>
          <strong className={item.jenis_transaksi === "pengeluaran" ? "finance-expense" : "finance-income"}>
            {item.jenis_transaksi === "pengeluaran" ? "−" : "+"}{money(item.nominal)}
          </strong>
        </div>
      ))}
      {cash.length === 0 && <p className="muted small">Belum ada transaksi.</p>}
    </section>
  );
}
