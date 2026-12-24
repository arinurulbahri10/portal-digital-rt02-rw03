import { useMemo, useState } from "react";
import { Activity } from "lucide-react";
import { DASHBOARD_DONUT_COLORS } from "../constants/dashboard";
import { money } from "../utils/format";

type FinanceMonth = { key: string; label: string; income: number; expense: number };
type CategoryTotal = { name: string; value: number };

type DashboardFinanceChartsProps = {
  financeMonths: FinanceMonth[];
  maxTrend: number;
  incomeByCategory: CategoryTotal[];
  expenseByCategory: CategoryTotal[];
  totalIncome: number;
  totalExpense: number;
};

const donutStyle = (items: CategoryTotal[]) => {
  const colors = DASHBOARD_DONUT_COLORS;
  let cursor = 0;
  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  const parts = items.map((item, index) => {
    const start = cursor;
    cursor += item.value;
    return colors[index % colors.length] + " " + (start / total * 100) + "% " + (cursor / total * 100) + "%";
  });
  return { background: parts.length ? "conic-gradient(" + parts.join(",") + ")" : "#eaf0f7" };
};

const formatAxis = (value: number) => {
  if (value >= 1_000_000) return (value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " jt";
  if (value >= 1_000) return (value / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 0 }) + " rb";
  return Math.round(value).toLocaleString("id-ID");
};

export function DashboardFinanceCharts({
  financeMonths,
  maxTrend,
  incomeByCategory,
  expenseByCategory,
  totalIncome,
  totalExpense,
}: DashboardFinanceChartsProps) {
  const [range, setRange] = useState<"3 Bulan" | "6 Bulan" | "12 Bulan" | "Semua">("6 Bulan");
  const [windowOffset, setWindowOffset] = useState(0);
  const [selectedKey, setSelectedKey] = useState("");
  const count = range === "3 Bulan" ? 3 : range === "6 Bulan" ? 6 : range === "12 Bulan" ? 12 : financeMonths.length;
  const maxWindowOffset = Math.max(0, Math.ceil(financeMonths.length / Math.max(1, count)) - 1);
  const displayMonths = useMemo(() => {
    if (range === "Semua") return financeMonths;
    const end = Math.max(0, financeMonths.length + windowOffset * count);
    return financeMonths.slice(Math.max(0, end - count), end);
  }, [financeMonths, range, windowOffset, count]);
  const selectedMonth = displayMonths.find(month => month.key === selectedKey) ?? displayMonths[displayMonths.length - 1];
  const chartMax = Math.max(1, ...displayMonths.flatMap(month => [month.income, month.expense]));
  const chartWidth = Math.max(330, 64 * displayMonths.length + 52);
  const pointX = (index: number) => 48 + index * (chartWidth - 66) / Math.max(1, displayMonths.length - 1);
  const periodTitle = displayMonths.length
    ? displayMonths.length === 1 ? displayMonths[0].label : displayMonths[0].label + " – " + displayMonths[displayMonths.length - 1].label
    : "Belum ada periode";
  const maxTrend = chartMax;

  return (
    <>
      <section className="panel finance-chart-panel">
        <div className="finance-section-head">
          <div><h3>Tren keuangan</h3><p>Pemasukan dan pengeluaran per bulan</p></div>
        </div>
        <div className="finance-period-controls" role="group" aria-label="Rentang tren keuangan">
          {(["3 Bulan", "6 Bulan", "12 Bulan", "Semua"] as const).map(option => (
            <button key={option} type="button" className={range === option ? "is-active" : ""} aria-pressed={range === option} onClick={() => { setRange(option); setWindowOffset(0); }}>
              {option}
            </button>
          ))}
        </div>
        {financeMonths.length === 0 ? <div className="empty-state"><Activity size={24}/><b>Belum ada data tren</b><span>Grafik akan terbentuk setelah transaksi kas tercatat.</span></div> : <>
          <div className="finance-period-navigation">
            <button type="button" aria-label="Periode sebelumnya" onClick={() => setWindowOffset(value => value - 1)} disabled={range === "Semua" || windowOffset <= -maxWindowOffset}><span aria-hidden="true">‹</span></button>
            <strong>{periodTitle}</strong>
            <button type="button" aria-label="Periode berikutnya" onClick={() => setWindowOffset(value => value + 1)} disabled={range === "Semua" || windowOffset >= 0}><span aria-hidden="true">›</span></button>
          </div>
          <div className="finance-legend"><span><i className="legend-income"/>Pemasukan</span><span><i className="legend-expense"/>Pengeluaran</span></div>
          <div className="finance-chart-scroll" role="group" aria-label="Grafik tren keuangan">
            <svg width={chartWidth} viewBox={`0 0 ${chartWidth} 166`} role="img" aria-label={`Grafik tren pemasukan dan pengeluaran ${displayMonths.length} bulan`}>
              <defs><linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity=".2"/><stop offset="100%" stopColor="#3b82f6" stopOpacity="0"/></linearGradient></defs>
              {[20,52,84,116].map((y, index) => <g key={y}><line x1="48" x2={chartWidth - 12} y1={y} y2={y} stroke="#edf2f8" strokeDasharray="3 4"/><text x="42" y={y + 3} textAnchor="end" fontSize="9" fill="#8292a8">{formatAxis(maxTrend * (3-index) / 3)}</text></g>)}
              <polygon points={displayMonths.map((m,i)=>`${pointX(i)},${116-(m.income/maxTrend)*96}`).join(" ")+` ${pointX(displayMonths.length-1)},116 48,116`} fill="url(#incomeFill)"/>
              <polyline points={displayMonths.map((m,i)=>`${pointX(i)},${116-(m.income/maxTrend)*96}`).join(" ")} fill="none" stroke="#3478e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <polyline points={displayMonths.map((m,i)=>`${pointX(i)},${116-(m.expense/maxTrend)*96}`).join(" ")} fill="none" stroke="#91a9c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              {displayMonths.map((m,i) => <g key={m.key} onClick={() => setSelectedKey(m.key)} style={{cursor:"pointer"}}>
                <line x1={pointX(i)} x2={pointX(i)} y1="15" y2="116" stroke={selectedKey===m.key ? "#3478e5" : "transparent"} strokeDasharray="3 3"/>
                <circle cx={pointX(i)} cy={116-(m.income/maxTrend)*96} r={selectedKey===m.key?5:3.5} fill="#3478e5" stroke="#fff" strokeWidth="1.5"/>
                <circle cx={pointX(i)} cy={116-(m.expense/maxTrend)*96} r={selectedKey===m.key?5:3.5} fill="#91a9c7" stroke="#fff" strokeWidth="1.5"/>
                <rect x={pointX(i)-Math.max(24,chartWidth/displayMonths.length/2)} y="0" width={Math.max(48,chartWidth/displayMonths.length)} height="145" fill="transparent"/>
                <text x={pointX(i)} y="143" textAnchor="middle" fontSize="9" fill="#8292a8">{m.label}</text>
              </g>)}
            </svg>
          </div>
          <div className="finance-selected-month">
            <strong>{selectedMonth?.label ?? "Pilih bulan"}</strong>
            <div><span><i className="legend-income"/>Pemasukan</span><b>{money(selectedMonth?.income ?? 0)}</b></div>
            <div><span><i className="legend-expense"/>Pengeluaran</span><b>{money(selectedMonth?.expense ?? 0)}</b></div>
          </div>
          <div className="finance-chart-foot"><span>Total pemasukan <b>{money(displayMonths.reduce((n,x)=>n+x.income,0))}</b></span><span>Total pengeluaran <b>{money(displayMonths.reduce((n,x)=>n+x.expense,0))}</b></span></div>
        </>}
      </section>
      <section className="finance-donut-grid">
        <article className="panel finance-donut-panel"><div className="finance-section-head"><div><h3>Kategori pemasukan</h3><p>Berdasarkan buku kas</p></div></div><div className="finance-donut-wrap"><div className="finance-donut" style={donutStyle(incomeByCategory)}><div><b>{money(totalIncome)}</b><small>Total</small></div></div></div><div className="finance-category-list">{incomeByCategory.length?incomeByCategory.slice(0,4).map((x,i)=><div key={x.name}><i style={{background:["#2563eb","#16a982","#f4bd45","#35a9e8"][i%4]}}/><span>{x.name} · {totalIncome?Math.round(x.value/totalIncome*100):0}%</span><b>{money(x.value)}</b></div>):<small>Belum ada pemasukan tercatat.</small>}</div></article>
        <article className="panel finance-donut-panel"><div className="finance-section-head"><div><h3>Kategori pengeluaran</h3><p>Berdasarkan buku kas</p></div></div><div className="finance-donut-wrap"><div className="finance-donut expense-donut" style={donutStyle(expenseByCategory)}><div><b>{money(totalExpense)}</b><small>Total</small></div></div></div><div className="finance-category-list">{expenseByCategory.length?expenseByCategory.slice(0,4).map((x,i)=><div key={x.name}><i style={{background:["#315fe8","#16a982","#f4bd45","#35a9e8"][i%4]}}/><span>{x.name} · {totalExpense?Math.round(x.value/totalExpense*100):0}%</span><b>{money(x.value)}</b></div>):<small>Belum ada pengeluaran tercatat.</small>}</div></article>
      </section>
    </>
  );
}
