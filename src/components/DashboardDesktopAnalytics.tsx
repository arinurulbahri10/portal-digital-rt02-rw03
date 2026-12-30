import { Activity } from "lucide-react";
import { money } from "../utils/format";
import type { CategoryTotal, FinanceMonth } from "../utils/financeOverview";

type Props = {
  financeMonths: FinanceMonth[];
  maxTrend: number;
  incomeByCategory: CategoryTotal[];
  expenseByCategory: CategoryTotal[];
};

export function DashboardDesktopAnalytics({
  financeMonths,
  incomeByCategory,
  expenseByCategory
}: Props) {
  const maxTrend = Math.max(1, ...financeMonths.flatMap(month => [month.income, month.expense]));
  return (
              <section className="desktop-finance-analytics">
                <article className="panel desktop-trend-panel"><div className="panel-heading"><div><h3>Tren Keuangan</h3><p>Pemasukan dan pengeluaran per bulan</p></div><span className="finance-chart-tag">6 bulan</span></div>
                  {financeMonths.length===0?<div className="empty-state"><Activity size={24}/><b>Belum ada data tren</b><span>Grafik akan terbentuk setelah transaksi kas tercatat.</span></div>:<><div className="finance-legend"><span><i className="legend-income"/>Pemasukan</span><span><i className="legend-expense"/>Pengeluaran</span></div><div className="desktop-trend-svg desktop-bar-chart"><svg viewBox="0 0 640 210" role="img" aria-label="Grafik batang perbandingan pemasukan dan pengeluaran enam bulan"><g>{[28,61,94,127,160].map(y=><line key={y} x1="22" x2="618" y1={y} y2={y} stroke="#eaf0f7" strokeDasharray="4 6"/>)}</g>{financeMonths.map((m,i)=>{const center=58+i*104;const incomeHeight=(m.income/maxTrend)*118;const expenseHeight=(m.expense/maxTrend)*118;return <g key={m.key}><rect x={center-25} y={160-incomeHeight} width="22" height={incomeHeight} rx="5" fill="#3478e5"><title>{m.label} · Pemasukan: {money(m.income)}</title></rect><rect x={center+3} y={160-expenseHeight} width="22" height={expenseHeight} rx="5" fill="#91a9c7"><title>{m.label} · Pengeluaran: {money(m.expense)}</title></rect><text x={center+1} y="188" textAnchor="middle" fontSize="11" fontWeight="600" fill="#8292a8">{m.label}</text></g>})}<line x1="22" x2="618" y1="160" y2="160" stroke="#dce5f0"/></svg></div></>}
                </article>
                <div className="desktop-category-panels">
                  {([[ "Pemasukan per Kategori", incomeByCategory, "income" ],[ "Pengeluaran per Kategori", expenseByCategory, "expense" ]] as const).map(([title,items,kind])=>{const palette=kind==="income"?["#2563eb","#4f8df7","#7cb4ff","#9bc8ff","#b8d5ff"]:["#d95b54","#e77b70","#f09b8e","#f4b8ad","#f8d2ca"];const total=items.reduce((sum,x)=>sum+x.value,0);const circumference=2*Math.PI*47;let offset=0;return <article className="panel" key={kind}><div className="panel-heading"><div><h3>{title}</h3><p>Komposisi berdasarkan kategori</p></div></div>{items.length?<div className="desktop-donut-layout"><div className="desktop-donut-chart"><svg viewBox="0 0 112 112" role="img" aria-label={title}><circle cx="56" cy="56" r="47" fill="none" stroke="#edf2f8" strokeWidth="14"/>{items.slice(0,5).map((x,i)=>{const amount=total>0?x.value/total*circumference:0;const node=<circle key={x.name} cx="56" cy="56" r="47" fill="none" stroke={palette[i%palette.length]} strokeWidth="14" strokeDasharray={amount+" "+(circumference-amount)} strokeDashoffset={-offset} transform="rotate(-90 56 56)" strokeLinecap="butt"><title>{x.name}: {money(x.value)}</title></circle>;offset+=amount;return node;})}<text x="56" y="52" textAnchor="middle" className="desktop-donut-total-value">{money(total)}</text><text x="56" y="67" textAnchor="middle" className="desktop-donut-total-label">Total</text></svg></div><div className="desktop-donut-legend">{items.slice(0,5).map((x,i)=><div key={x.name}><span className="desktop-category-dot" style={{background:palette[i%palette.length]}}/><span>{x.name}</span><b>{money(x.value)}</b></div>)}</div></div>:<><div className="desktop-donut-layout desktop-donut-empty-layout"><div className="desktop-donut-chart"><svg viewBox="0 0 112 112" role="img" aria-label={`${title}: total Rp0`}><circle cx="56" cy="56" r="47" fill="none" stroke="#edf2f8" strokeWidth="14"/><text x="56" y="52" textAnchor="middle" className="desktop-donut-total-value">{money(0)}</text><text x="56" y="67" textAnchor="middle" className="desktop-donut-total-label">Total</text></svg></div></div><div className="desktop-donut-empty">Belum ada {kind==="income"?"pemasukan":"pengeluaran"} tercatat.</div></>}</article>})}
                </div>
              </section>
  );
}
