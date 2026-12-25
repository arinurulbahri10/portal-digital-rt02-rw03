import type { Cash } from "../types";
import { money, dateID } from "../utils/format";
import { TransactionTypeIcon } from "./TransactionTypeIcon";

type DashboardRecentActivityProps = {
  cash: Cash[];
  cashDisplayDescription: (item: Cash) => string;
  onViewAll: () => void;
};

type ActivityGroup = {
  key: string;
  item: Cash;
  total: number;
  count: number;
};

function groupRecentCashActivity(cash: Cash[]): ActivityGroup[] {
  const groups = new Map<string, ActivityGroup>();
  for (const item of cash) {
    const key = item.pembayaran_iuran_batch_id != null
      ? `batch:${item.pembayaran_iuran_batch_id}`
      : `cash:${item.id}`;
    const current = groups.get(key);
    if (current) {
      current.total += Number(item.nominal) || 0;
      current.count += 1;
    } else {
      groups.set(key, {
        key,
        item,
        total: Number(item.nominal) || 0,
        count: 1,
      });
    }
  }
  return [...groups.values()];
}

export function DashboardRecentActivity({ cash, cashDisplayDescription, onViewAll }: DashboardRecentActivityProps) {
  const activities = groupRecentCashActivity(cash);
  return (
    <section className="panel finance-activity">
      <div className="finance-section-head">
        <div><h3>Aktivitas terbaru</h3><p>Transaksi kas terakhir</p></div>
        <button className="text-button" onClick={onViewAll}>Lihat semua</button>
      </div>
      {activities.slice(0, 4).map(activity => (
        <div className="finance-activity-row" key={activity.key}>
          <TransactionTypeIcon type={activity.item.jenis_transaksi === "pengeluaran" ? "pengeluaran" : "pemasukan"} size="sm" />
          <div><b>{cashDisplayDescription(activity.item)}</b><small>{dateID(activity.item.tanggal_transaksi)}</small></div>
          <strong className={activity.item.jenis_transaksi === "pengeluaran" ? "finance-expense" : "finance-income"}>
            {activity.item.jenis_transaksi === "pengeluaran" ? "−" : "+"}{money(activity.total)}
          </strong>
        </div>
      ))}
      {cash.length === 0 && <p className="muted small">Belum ada transaksi.</p>}
    </section>
  );
}
