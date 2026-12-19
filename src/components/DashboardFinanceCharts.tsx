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

export function DashboardFinanceCharts({
  financeMonths,
  maxTrend,
  incomeByCategory,
  expenseByCategory,
  totalIncome,
  totalExpense,
}: DashboardFinanceChartsProps) {
  return (
    <>
      <section className="panel finance-chart-panel"><div className="finance-section-head"><div><h3>Tren keuangan</h3><p>Pemasukan dan pengeluaran per bulan</p></div><span className="finance-chart-tag">6 bulan</span></div>
        {financeMonths.length === 0 ? <div className="empty-state"><Activity size={24}/><b>Belum ada data tren</b><span>Grafik akan terbentuk setelah transaksi kas tercatat.</span></div> : <>
          <div className="finance-legend"><span><i className="legend-income"/>Pemasukan</span><span><i className="legend-expense"/>Pengeluaran</span></div>
          <div className="finance-chart-scroll"><svg viewBox="0 0 330 138" role="img" aria-label="Grafik tren pemasukan dan pengeluaran enam bulan"><defs><linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity=".2"/><stop offset="100%" stopColor="#3b82f6" stopOpacity="0"/></linearGradient></defs>
            {[24,52,80,108].map(y=><line key={y} x1="8" x2="322" y1={y} y2={y} stroke="#edf2f8" strokeDasharray="3 4"/>)}
            <polygon points={financeMonths.map((m,i)=>`${12+i*61},${108-(m.income/maxTrend)*78}`).join(" ")+ " 317,108 12,108"} fill="url(#incomeFill)"/>
            <polyline points={financeMonths.map((m,i)=>`${12+i*61},${108-(m.income/maxTrend)*78}`).join(" ")} fill="none" stroke="#3478e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            <polyline points={financeMonths.map((m,i)=>`${12+i*61},${108-(m.expense/maxTrend)*78}`).join(" ")} fill="none" stroke="#91a9c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            {financeMonths.length>0&&<><circle cx={12+(financeMonths.length-1)*61} cy={108-(financeMonths[financeMonths.length-1].income/maxTrend)*78} r="3.5" fill="#3478e5" stroke="#fff" strokeWidth="1.8"/><circle cx={12+(financeMonths.length-1)*61} cy={108-(financeMonths.length-1)*61>=0?108-(financeMonths[financeMonths.length-1].expense/maxTrend)*78:108} r="3.5" fill="#91a9c7" stroke="#fff" strokeWidth="1.8"/></>}
            {financeMonths.map((m,i)=><text key={m.key} x={12+i*61} y="130" textAnchor="middle" fontSize="9" fill="#8a9aaf">{m.label}</text>)}
          </svg></div>
          <div className="finance-chart-foot"><span>Total pemasukan <b>{money(financeMonths.reduce((n,x)=>n+x.income,0))}</b></span><span>Total pengeluaran <b>{money(financeMonths.reduce((n,x)=>n+x.expense,0))}</b></span></div>
        </>}
      </section>
      <section className="finance-donut-grid">
        <article className="panel finance-donut-panel"><div className="finance-section-head"><div><h3>Kategori pemasukan</h3><p>Berdasarkan buku kas</p></div></div><div className="finance-donut-wrap"><div className="finance-donut" style={donutStyle(incomeByCategory)}><div><b>{money(totalIncome)}</b><small>Total</small></div></div></div><div className="finance-category-list">{incomeByCategory.length?incomeByCategory.slice(0,4).map((x,i)=><div key={x.name}><i style={{background:["#2563eb","#16a982","#f4bd45","#35a9e8"][i%4]}}/><span>{x.name} · {totalIncome?Math.round(x.value/totalIncome*100):0}%</span><b>{money(x.value)}</b></div>):<small>Belum ada pemasukan tercatat.</small>}</div></article>
        <article className="panel finance-donut-panel"><div className="finance-section-head"><div><h3>Kategori pengeluaran</h3><p>Berdasarkan buku kas</p></div></div><div className="finance-donut-wrap"><div className="finance-donut expense-donut" style={donutStyle(expenseByCategory)}><div><b>{money(totalExpense)}</b><small>Total</small></div></div></div><div className="finance-category-list">{expenseByCategory.length?expenseByCategory.slice(0,4).map((x,i)=><div key={x.name}><i style={{background:["#315fe8","#16a982","#f4bd45","#35a9e8"][i%4]}}/><span>{x.name} · {totalExpense?Math.round(x.value/totalExpense*100):0}%</span><b>{money(x.value)}</b></div>):<small>Belum ada pengeluaran tercatat.</small>}</div></article>
      </section>
    </>
  );
}
