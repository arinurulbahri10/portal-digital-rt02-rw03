import { useEffect, useMemo, useState } from "react";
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
  incomeByCategory,
  expenseByCategory,
  totalIncome,
  totalExpense,
}: DashboardFinanceChartsProps) {
  const [range, setRange] = useState<"3 Bulan" | "6 Bulan" | "12 Bulan" | "Semua">("6 Bulan");
  // Zero is the newest window; negative values move backward in complete windows.
  const [windowOffset, setWindowOffset] = useState(0);
  const [selectedKey, setSelectedKey] = useState("");
  const count = range === "3 Bulan" ? 3 : range === "6 Bulan" ? 6 : range === "12 Bulan" ? 12 : Math.max(1, financeMonths.length);

  const monthSerial = (key: string) => {
    const [year, month] = key.split("-").map(Number);
    return year * 12 + month - 1;
  };
  const monthKeyFromSerial = (serial: number) => {
    const year = Math.floor(serial / 12);
    const month = serial % 12 + 1;
    return String(year).padStart(4, "0") + "-" + String(month).padStart(2, "0");
  };
  const monthLabelFromSerial = (serial: number) => {
    const year = Math.floor(serial / 12);
    const month = serial % 12;
    return new Date(Date.UTC(year, month, 1)).toLocaleDateString("id-ID", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });
  };

  const firstSourceMonth = financeMonths[0];
  const lastSourceMonth = financeMonths[financeMonths.length - 1];
  const firstSerial = firstSourceMonth ? monthSerial(firstSourceMonth.key) : 0;
  const latestSerial = lastSourceMonth ? monthSerial(lastSourceMonth.key) : 0;
  const sourceMonthSpan = financeMonths.length ? latestSerial - firstSerial + 1 : 0;
  const maxWindowOffset = range === "Semua" || !financeMonths.length
    ? 0
    : Math.max(0, Math.ceil(sourceMonthSpan / count) - 1);

  const displayMonths = useMemo(() => {
    if (!financeMonths.length) return [];
    const sourceByKey = new Map(financeMonths.map(month => [month.key, month]));
    const first = monthSerial(financeMonths[0].key);
    const latest = monthSerial(financeMonths[financeMonths.length - 1].key);

    if (range === "Semua") {
      return Array.from({ length: latest - first + 1 }, (_, index) => {
        const serial = first + index;
        const key = monthKeyFromSerial(serial);
        return sourceByKey.get(key) ?? { key, label: monthLabelFromSerial(serial), income: 0, expense: 0 };
      });
    }

    const end = latest + windowOffset * count;
    const start = end - count + 1;
    return Array.from({ length: count }, (_, index) => {
      const serial = start + index;
      const key = monthKeyFromSerial(serial);
      return sourceByKey.get(key) ?? { key, label: monthLabelFromSerial(serial), income: 0, expense: 0 };
    });
  }, [financeMonths, range, windowOffset, count]);

  const lastVisibleKey = displayMonths[displayMonths.length - 1]?.key ?? "";
  useEffect(() => {
    if (!displayMonths.some(month => month.key === selectedKey)) {
      setSelectedKey(lastVisibleKey);
    }
  }, [displayMonths, lastVisibleKey, selectedKey]);

  const selectedMonth = displayMonths.find(month => month.key === selectedKey) ?? displayMonths[displayMonths.length - 1];
  const chartMax = Math.max(1, ...displayMonths.flatMap(month => [month.income, month.expense]));
  // Use a stable logical viewBox and let the SVG scale to its container at every breakpoint.
  const chartWidth = 360;
  const chartHeight = 196;
  // Reserve balanced safe space for Y-axis values and the final month label/point.
  const plotLeft = 56;
  const plotRight = chartWidth - 26;
  const plotTop = 24;
  const plotBottom = 145;
  const pointX = (index: number) => displayMonths.length === 1
    ? (plotLeft + plotRight) / 2
    : plotLeft + index * (plotRight - plotLeft) / (displayMonths.length - 1);
  const pointY = (value: number) => plotBottom - (Math.max(0, value) / chartMax) * (plotBottom - plotTop);
  const incomePoints = displayMonths.map((month, index) => `${pointX(index)},${pointY(month.income)}`).join(" ");
  const expensePoints = displayMonths.map((month, index) => `${pointX(index)},${pointY(month.expense)}`).join(" ");
  // Keep every data point, but thin only the month labels on dense ranges.
  // Always retain the first and last labels, leaving at least one label slot between them.
  const visibleLabelIndices = useMemo(() => {
    const length = displayMonths.length;
    if (length <= 6) return new Set(displayMonths.map((_, index) => index));
    const last = length - 1;
    const step = Math.ceil(length / 6);
    const indices = new Set<number>([0, last]);
    for (let index = step; index < last - 1; index += step) indices.add(index);
    return indices;
  }, [displayMonths]);
  const periodTitle = displayMonths.length
    ? displayMonths.length === 1 ? displayMonths[0].label : displayMonths[0].label + " – " + displayMonths[displayMonths.length - 1].label
    : "Belum ada periode";

  const moveWindow = (direction: -1 | 1) => {
    setWindowOffset(current => Math.max(-maxWindowOffset, Math.min(0, current + direction)));
  };

  return (
    <>
      <section className="panel finance-chart-panel">
        <div className="finance-section-head">
          <div><h3>Tren keuangan</h3><p>Pemasukan dan pengeluaran per bulan</p></div>
        </div>
        <div className="finance-period-controls" role="group" aria-label="Rentang tren keuangan">
          {(["3 Bulan", "6 Bulan", "12 Bulan", "Semua"] as const).map(option => (
            <button key={option} type="button" className={range === option ? "is-active" : ""} aria-pressed={range === option}
              onClick={() => { setRange(option); setWindowOffset(0); }}>
              {option}
            </button>
          ))}
        </div>
        {financeMonths.length === 0 ? (
          <div className="empty-state"><Activity size={24}/><b>Belum ada data tren</b><span>Grafik akan terbentuk setelah transaksi kas tercatat.</span></div>
        ) : (
          <>
            <div className="finance-period-navigation">
              <button type="button" aria-label="Periode sebelumnya" onClick={() => moveWindow(-1)}
                disabled={range === "Semua" || windowOffset <= -maxWindowOffset}><span aria-hidden="true">‹</span></button>
              <strong>{periodTitle}</strong>
              <button type="button" aria-label="Periode berikutnya" onClick={() => moveWindow(1)}
                disabled={range === "Semua" || windowOffset >= 0}><span aria-hidden="true">›</span></button>
            </div>
            <div className="finance-legend" aria-label="Legenda grafik">
              <span><i className="legend-income"/>Pemasukan</span><span><i className="legend-expense"/>Pengeluaran</span>
            </div>
            <div className="finance-chart-scroll" role="region" aria-label="Grafik tren keuangan" tabIndex={0} style={{ overflowX: "hidden" }}>
              <svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ width: "100%", minWidth: 0, maxWidth: "100%", height: "auto", flex: "0 1 auto" }} role="img"
                aria-label={`Grafik tren pemasukan dan pengeluaran: ${periodTitle}`} preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3478e5" stopOpacity=".22"/>
                    <stop offset="100%" stopColor="#3478e5" stopOpacity=".02"/>
                  </linearGradient>
                </defs>
                {[0, 1, 2, 3].map(index => {
                  const y = plotTop + index * (plotBottom - plotTop) / 3;
                  return <g key={index}>
                    <line x1={plotLeft} x2={plotRight} y1={y} y2={y} stroke="#dce6f2" strokeWidth="1" strokeDasharray="3 4"/>
                    <text x={plotLeft - 7} y={y + 3} textAnchor="end" fontSize="10" fill="#63758d">{formatAxis(chartMax * (3 - index) / 3)}</text>
                  </g>;
                })}
                {displayMonths.length > 1 && (
                  <polygon points={`${incomePoints} ${pointX(displayMonths.length - 1)},${plotBottom} ${pointX(0)},${plotBottom}`}
                    fill="url(#incomeFill)"/>
                )}
                {displayMonths.length > 1 && <polyline points={incomePoints} fill="none" stroke="#2168d5" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>}
                {displayMonths.length > 1 && <polyline points={expensePoints} fill="none" stroke="#d16a35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>}
                {displayMonths.map((month, index) => (
                  <g key={month.key} role="button" tabIndex={0}
                    aria-label={`${month.label}: pemasukan ${money(month.income)}, pengeluaran ${money(month.expense)}`}
                    onClick={() => setSelectedKey(month.key)}
                    onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedKey(month.key); } }}
                    style={{ cursor: "pointer" }}>
                    {selectedKey === month.key && <line x1={pointX(index)} x2={pointX(index)} y1={plotTop - 4} y2={plotBottom + 5} stroke="#8aa8ce" strokeWidth="1.5" strokeDasharray="3 4"/>}
                    <circle cx={pointX(index)} cy={pointY(month.income)} r={selectedKey === month.key ? 5.5 : 4} fill="#2168d5" stroke="#fff" strokeWidth="1.8"/>
                    <circle cx={pointX(index)} cy={pointY(month.expense)} r={selectedKey === month.key ? 5.5 : 4} fill="#d16a35" stroke="#fff" strokeWidth="1.8"/>
                    {(visibleLabelIndices.has(index) || (selectedKey === month.key && [...visibleLabelIndices].every(visibleIndex => Math.abs(visibleIndex - index) > 1))) && (
                      <text x={pointX(index)} y="174" textAnchor="middle" fontSize="9" fontWeight={selectedKey === month.key ? "700" : "500"} fill="#53677f">{month.label}</text>
                    )}
                  </g>
                ))}
              </svg>
            </div>
            <div className="finance-selected-month">
              <strong>{selectedMonth?.label ?? "Pilih bulan"}</strong>
              <div><span><i className="legend-income"/>Pemasukan</span><b>{money(selectedMonth?.income ?? 0)}</b></div>
              <div><span><i className="legend-expense"/>Pengeluaran</span><b>{money(selectedMonth?.expense ?? 0)}</b></div>
            </div>
            <div className="finance-chart-foot">
              <span>Total pemasukan <b>{money(displayMonths.reduce((sum, item) => sum + item.income, 0))}</b></span>
              <span>Total pengeluaran <b>{money(displayMonths.reduce((sum, item) => sum + item.expense, 0))}</b></span>
            </div>
          </>
        )}
      </section>
      <section className="finance-donut-grid">
        <article className="panel finance-donut-panel"><div className="finance-section-head"><div><h3>Kategori pemasukan</h3><p>Berdasarkan buku kas</p></div></div><div className="finance-donut-wrap"><div className="finance-donut" style={donutStyle(incomeByCategory)}><div><b>{money(totalIncome)}</b><small>Total</small></div></div></div><div className="finance-category-list">{incomeByCategory.length ? incomeByCategory.slice(0, 4).map((item, index) => <div key={item.name}><i style={{background:["#2563eb","#16a982","#f4bd45","#35a9e8"][index % 4]}}/><span>{item.name} · {totalIncome ? Math.round(item.value / totalIncome * 100) : 0}%</span><b>{money(item.value)}</b></div>) : <small>Belum ada pemasukan tercatat.</small>}</div></article>
        <article className="panel finance-donut-panel"><div className="finance-section-head"><div><h3>Kategori pengeluaran</h3><p>Berdasarkan buku kas</p></div></div><div className="finance-donut-wrap"><div className="finance-donut expense-donut" style={donutStyle(expenseByCategory)}><div><b>{money(totalExpense)}</b><small>Total</small></div></div></div><div className="finance-category-list">{expenseByCategory.length ? expenseByCategory.slice(0, 4).map((item, index) => <div key={item.name}><i style={{background:["#315fe8","#16a982","#f4bd45","#35a9e8"][index % 4]}}/><span>{item.name} · {totalExpense ? Math.round(item.value / totalExpense * 100) : 0}%</span><b>{money(item.value)}</b></div>) : <small>Belum ada pengeluaran tercatat.</small>}</div></article>
      </section>
    </>
  );
}
