import { Activity, BookOpen, ReceiptText, Users } from "lucide-react";
import type { Cash } from "../types";
import type { CategoryTotal, FinanceMonth } from "../utils/financeOverview";
import { DashboardWelcome } from "./DashboardWelcome";
import { DashboardStats } from "./DashboardStats";
import { MobileFinanceSummary } from "./MobileFinanceSummary";
import { DashboardFinanceCharts } from "./DashboardFinanceCharts";
import { DashboardRecentActivity } from "./DashboardRecentActivity";
import { DashboardDesktopAnalytics } from "./DashboardDesktopAnalytics";
import { DashboardActivityAndShortcuts } from "./DashboardActivityAndShortcuts";

type Props = {
  accountName: string;
  isOnline: boolean;
  loading: boolean;
  onRefresh: () => void;
  balance: number;
  totalIncome: number;
  totalExpense: number;
  familyCount: number;
  databaseConnected: boolean;
  financeMonths: FinanceMonth[];
  maxTrend: number;
  incomeByCategory: CategoryTotal[];
  expenseByCategory: CategoryTotal[];
  cash: Cash[];
  cashDisplayDescription: (item: Cash) => string;
  onViewCash: () => void;
  onNavigate: (target: string) => void;
};

export function DashboardPage({
  accountName,
  isOnline,
  loading,
  onRefresh,
  balance,
  totalIncome,
  totalExpense,
  familyCount,
  databaseConnected,
  financeMonths,
  maxTrend,
  incomeByCategory,
  expenseByCategory,
  cash,
  cashDisplayDescription,
  onViewCash,
  onNavigate,
}: Props) {
  return (
    <>
      <DashboardWelcome accountName={accountName} isOnline={isOnline} loading={loading} onRefresh={onRefresh} />
      <div className="finance-mobile-dashboard">
        <MobileFinanceSummary balance={balance} loading={loading} databaseConnected={databaseConnected} totalIncome={totalIncome} totalExpense={totalExpense} />
        <section className="finance-shortcuts" aria-label="Akses cepat">
          <button type="button" onClick={() => onNavigate("Data Keluarga")}><span className="shortcut-icon"><Users size={21} strokeWidth={2}/></span><span>Data keluarga</span></button>
          <button type="button" onClick={() => onNavigate("Pembayaran")}><span className="shortcut-icon"><ReceiptText size={21} strokeWidth={2}/></span><span>Pembayaran</span></button>
          <button type="button" onClick={() => onNavigate("Buku Kas")}><span className="shortcut-icon"><BookOpen size={21} strokeWidth={2}/></span><span>Buku kas</span></button>
          <button type="button" onClick={() => onNavigate("Laporan")}><span className="shortcut-icon"><Activity size={21} strokeWidth={2}/></span><span>Laporan</span></button>
        </section>
        <DashboardFinanceCharts financeMonths={financeMonths} maxTrend={maxTrend} incomeByCategory={incomeByCategory} expenseByCategory={expenseByCategory} totalIncome={totalIncome} totalExpense={totalExpense} />
        <DashboardRecentActivity cash={cash} cashDisplayDescription={cashDisplayDescription} onViewAll={onViewCash} />
      </div>
      <div className="finance-desktop-dashboard">
        <DashboardStats balance={balance} totalIncome={totalIncome} totalExpense={totalExpense} familyCount={familyCount} />
        <DashboardDesktopAnalytics financeMonths={financeMonths} maxTrend={maxTrend} incomeByCategory={incomeByCategory} expenseByCategory={expenseByCategory} />
        <DashboardActivityAndShortcuts cash={cash} cashDisplayDescription={cashDisplayDescription} onViewCash={onViewCash} onNavigate={onNavigate} />
      </div>
    </>
  );
}
