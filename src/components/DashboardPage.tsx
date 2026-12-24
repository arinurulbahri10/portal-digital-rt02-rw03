import { Activity, BookOpen, ReceiptText, Users } from "lucide-react";
import type { Cash, Role } from "../types";
import { canViewModule } from "../utils/roleAccess";
import type { CategoryTotal, FinanceMonth } from "../utils/financeOverview";
import { DashboardWelcome } from "./DashboardWelcome";
import { DashboardStats } from "./DashboardStats";
import { MobileFinanceSummary } from "./MobileFinanceSummary";
import { DashboardFinanceCharts } from "./DashboardFinanceCharts";
import { DashboardRecentActivity } from "./DashboardRecentActivity";
import { DashboardDesktopAnalytics } from "./DashboardDesktopAnalytics";
import { DashboardActivityAndShortcuts } from "./DashboardActivityAndShortcuts";

type Props = {
  role: Role | null;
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
  role,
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
  const canViewFinancialOverview =
    canViewModule(role, "Buku Kas") || canViewModule(role, "Laporan");

  return (
    <>
      <DashboardWelcome accountName={accountName} isOnline={isOnline} loading={loading} onRefresh={onRefresh} />
      {canViewFinancialOverview ? (
        <>
          <div className="finance-mobile-dashboard">
            {canViewModule(role, "Buku Kas") && (
              <MobileFinanceSummary
                balance={balance}
                loading={loading}
                databaseConnected={databaseConnected}
                totalIncome={totalIncome}
                totalExpense={totalExpense}
              />
            )}
            <section className="finance-shortcuts" aria-label="Akses cepat">
              {canViewModule(role, "Data Keluarga") && (
                <button type="button" onClick={() => onNavigate("Data Keluarga")}><Users size={22}/><span>Data keluarga</span></button>
              )}
              {canViewModule(role, "Pembayaran") && (
                <button type="button" onClick={() => onNavigate("Pembayaran")}><ReceiptText size={22}/><span>Pembayaran</span></button>
              )}
              {canViewModule(role, "Buku Kas") && (
                <button type="button" onClick={() => onNavigate("Buku Kas")}><BookOpen size={22}/><span>Buku kas</span></button>
              )}
              {canViewModule(role, "Laporan") && (
                <button type="button" onClick={() => onNavigate("Laporan")}><Activity size={22}/><span>Laporan</span></button>
              )}
            </section>
            {canViewModule(role, "Laporan") && (
              <DashboardFinanceCharts
                financeMonths={financeMonths}
                maxTrend={maxTrend}
                incomeByCategory={incomeByCategory}
                expenseByCategory={expenseByCategory}
                totalIncome={totalIncome}
                totalExpense={totalExpense}
              />
            )}
            {canViewModule(role, "Buku Kas") && (
              <DashboardRecentActivity
                role={role}
                cash={cash}
                cashDisplayDescription={cashDisplayDescription}
                onViewAll={onViewCash}
              />
            )}
          </div>
          <div className="finance-desktop-dashboard">
            {canViewModule(role, "Buku Kas") && (
              <DashboardStats
                balance={balance}
                totalIncome={totalIncome}
                totalExpense={totalExpense}
                familyCount={familyCount}
              />
            )}
            {canViewModule(role, "Laporan") && (
              <DashboardDesktopAnalytics
                financeMonths={financeMonths.slice(-6)}
                maxTrend={maxTrend}
                incomeByCategory={incomeByCategory}
                expenseByCategory={expenseByCategory}
              />
            )}
            <DashboardActivityAndShortcuts
              role={role}
              cash={cash}
              cashDisplayDescription={cashDisplayDescription}
              onViewCash={onViewCash}
              onNavigate={onNavigate}
            />
          </div>
        </>
      ) : (
        <section className="panel dashboard-operations-panel">
          <h3>Ruang Kerja Operasional</h3>
          <p>Akses akun ini dibatasi untuk tugas operasional pembayaran.</p>
          <button type="button" className="primary-small" onClick={() => onNavigate("Pembayaran")}>Buka Pembayaran</button>
        </section>
      )}
    </>
  );
}
