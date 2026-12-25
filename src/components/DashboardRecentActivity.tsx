import type { Cash } from "../types";
import { money, dateID } from "../utils/format";
import { TransactionTypeIcon } from "./TransactionTypeIcon";
import { groupCashTransactions } from "../utils/groupCashTransactions";

type DashboardRecentActivityProps = {
  cash: Cash[];
  cashDisplayDescription: (item: Cash) => string;
  onViewAll: () => void;
};

export function DashboardRecentActivity({ cash, cashDisplayDescription, onViewAll }: DashboardRecentActivityProps) {
  const activities = groupCashTransactions(cash);
  return (
    <section className="panel finance-activity">
      <div className="finance-section-head">
        <div><h3>Aktivitas terbaru</h3><p>Transaksi kas terakhir</p></div>
        <button className="text-button" onClick={onViewAll}>Lihat semua</button>
      </div>
      {activities.slice(0, 4).map(({ item, nominal, key }) => (
        <div className="finance-activity-row" key={key}>
          <TransactionTypeIcon type={item.jenis_transaksi === "pengeluaran" ? "pengeluaran" : "pemasukan"} size="sm" />
          <div><b>{cashDisplayDescription(item)}</b><small>{dateID(item.tanggal_transaksi)}</small></div>
          <strong className={activity.item.jenis_transaksi === "pengeluaran" ? "finance-expense" : "finance-income"}>
            {activity.item.jenis_transaksi === "pengeluaran" ? "−" : "+"}{money(nominal)}
          </strong>
        </div>
      ))}
      {cash.length === 0 && <p className="muted small">Belum ada transaksi.</p>}
    </section>
  );
}
