import {
  lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
WalletCards, CalendarDays, Plus
} from "lucide-react";
import { supabase } from "./lib/supabase";
import { useAccountActions } from "./hooks/useAccountActions";
import { NoticeToast } from "./components/NoticeToast";
import { DataTable } from "./components/DataTable";
import { AccountProfilePage } from "./components/AccountProfilePage";
import { AccountAccessPage } from "./components/AccountAccessPage";
import { LoginPage } from "./components/LoginPage";
import { PortalLoadingScreen } from "./components/PortalLoadingScreen";
import { ActionDialogs } from "./components/ActionDialogs";
const FamilyManagementPage = lazy(() => import("./components/FamilyManagementPage").then(module => ({ default: module.FamilyManagementPage })));
const DashboardPage = lazy(() => import("./components/DashboardPage").then(module => ({ default: module.DashboardPage })));
const SettingsPage = lazy(() => import("./components/SettingsPage").then(module => ({ default: module.SettingsPage })));
import { PaymentOverviewCards } from "./components/PaymentOverviewCards";
import { BillingOverviewCards } from "./components/BillingOverviewCards";
import { BillingPageHeader } from "./components/BillingPageHeader";
import { BillingListToolbar } from "./components/BillingListToolbar";
import { PaymentHistoryToolbar } from "./components/PaymentHistoryToolbar";
import { PaymentReceiptModal } from "./components/PaymentReceiptModal";
import { PaymentConfirmationModal } from "./components/PaymentConfirmationModal";
import { PaymentFamilyPicker } from "./components/PaymentFamilyPicker";
import { PaymentHistoryPanel } from "./components/PaymentHistoryPanel";
import { PaymentEntryPanel } from "./components/PaymentEntryPanel";
import { PaymentWorkspaceTabs } from "./components/PaymentWorkspaceTabs";
import { PageHeading } from "./components/PageHeading";
const CategoryManagementPage = lazy(() => import("./components/CategoryManagementPage").then(module => ({ default: module.CategoryManagementPage })));
import { MobileBottomNav } from "./components/MobileBottomNav";
import { MobileMoreMenu } from "./components/MobileMoreMenu";
import { PengumumanPage } from "./components/PengumumanPage";
import { Topbar } from "./components/Topbar";

import { money, dateID, getJakartaToday } from "./utils/format";
import { useNetworkStatus } from "./hooks/useNetworkStatus";
import { useFamilyManagementState } from "./hooks/useFamilyManagementState";
import { usePaymentManagementState } from "./hooks/usePaymentManagementState";
import { usePaymentCancellation } from "./hooks/usePaymentCancellation";
import { useCashManagementState } from "./hooks/useCashManagementState";
import { useBillingManagementState } from "./hooks/useBillingManagementState";
import { useExceptionManagementState } from "./hooks/useExceptionManagementState";
import { useSettingsManagementState } from "./hooks/useSettingsManagementState";
import { useAdminManagementState } from "./hooks/useAdminManagementState";
import { useAppShellState } from "./hooks/useAppShellState";
import { useAuthSession } from "./hooks/useAuthSession";
import { usePortalDataLoader } from "./hooks/usePortalDataLoader";
import { usePortalDataState } from "./hooks/usePortalDataState";
import { useSaveRtSettings } from "./hooks/useSaveRtSettings";
import { useReviewPayment } from "./hooks/useReviewPayment";

import { useRecordPayment } from "./hooks/useRecordPayment";
import { usePaymentReceiptActions } from "./hooks/usePaymentReceiptActions";
import { useSelectedPayment } from "./hooks/useSelectedPayment";
import { useBillingPageData } from "./hooks/useBillingPageData";
import { useCashPageData } from "./hooks/useCashPageData";

import { useCashCategoryManagement } from "./hooks/useCashCategoryManagement";
import { useAdminAccountManagement } from "./hooks/useAdminAccountManagement";
import { useDuesTypeManagement } from "./hooks/useDuesTypeManagement";
import { useExceptionManagement } from "./hooks/useExceptionManagement";
import { useCashTransaction } from "./hooks/useCashTransaction";
import { usePeriodActions } from "./hooks/usePeriodActions";
import { useFamilyImport } from "./hooks/useFamilyImport";
import { useFamilyImportPreview } from "./hooks/useFamilyImportPreview";
import { useFamilyManagementActions } from "./hooks/useFamilyManagementActions";
import { useFamilyExportActions } from "./hooks/useFamilyExportActions";
import { useAdminPageData } from "./hooks/useAdminPageData";
import { useCreatePeriod } from "./hooks/useCreatePeriod";


import { SelectedCashDetailOverlay } from "./components/SelectedCashDetailOverlay";
import { SelectedBillDetailOverlay } from "./components/SelectedBillDetailOverlay";
import { BillingPeriodFormV2 } from "./components/BillingPeriodFormV2";
import { BillingPeriodWorkspace } from "./components/BillingPeriodWorkspace";
import { BillingListPanel } from "./components/BillingListPanel";
import { BillingFamilyPeriodCard } from "./components/BillingFamilyPeriodCard";
import { groupBillsByFamily } from "./utils/billingFamilyGroups";
import { BillingEmptyState } from "./components/BillingEmptyState";
import { PaymentHistoryMobileCard } from "./components/PaymentHistoryMobileCard";
import { PaymentHistoryDesktopRow } from "./components/PaymentHistoryDesktopRow";
import { groupPaymentHistory } from "./utils/paymentHistoryGroups";
import { PortalSidebar } from "./components/PortalSidebar";
const FinancialReportPage = lazy(() => import("./components/FinancialReportPage").then(module => ({ default: module.FinancialReportPage })));
import { DuesTypeManagementPanel } from "./components/DuesTypeManagementPanel";
const ExceptionManagementPage = lazy(() => import("./components/ExceptionManagementPage").then(module => ({ default: module.ExceptionManagementPage })));
const CashManagementPage = lazy(() => import("./components/CashManagementPage").then(module => ({ default: module.CashManagementPage })));

import { buildDuesCode } from "./utils/billingCodes";
import { useCashPaymentDisplay } from "./hooks/useCashPaymentDisplay";
import { calculatePaidByBill } from "./utils/paymentTotals";
import { getPaymentPickerStatus } from "./utils/billStatus";
import { useFamilyPageData } from "./hooks/useFamilyPageData";
import { usePaymentHistoryData } from "./hooks/usePaymentHistoryData";
import { useSelectedFamilySummary } from "./hooks/useSelectedFamilySummary";
import { usePortalLookups } from "./hooks/usePortalLookups";
import { useBillStatus } from "./hooks/useBillStatus";
import type { ConfirmationConfig } from "./utils/confirmation";
import type { Bill } from "./types";

function App() {
  const {
    sessionReady,
    signedIn,
    setSignedIn,
    accountName,
    setAccountName,
    profileNameDraft,
    setProfileNameDraft,
  } = useAuthSession();
  const {
    profileSaving, setProfileSaving,
    accountMenuOpen, setAccountMenuOpen,
    role, setRole,
    active, setActive,
    billingTab, setBillingTab,
    sidebarOpen, setSidebarOpen,
    email, setEmail,
    password, setPassword,
    notice, setNotice,
    confirmation, setConfirmation,
    loading, setLoading,
    initialDataReady, setInitialDataReady,
    databaseConnected, setDatabaseConnected,
    search, setSearch,
    categoryForm, setCategoryForm,
  } = useAppShellState();
  function requestConfirmation(config: ConfirmationConfig) {
    setConfirmation({ ...config, tone: config.tone || "primary" });
  }

  const [calendarMonth, setCalendarMonth] = useState(() => getJakartaToday().slice(0, 7));

  useEffect(() => {
    if (!signedIn) return;

    const refreshCalendarMonth = () => {
      const nextMonth = getJakartaToday().slice(0, 7);
      setCalendarMonth(currentMonth => currentMonth === nextMonth ? currentMonth : nextMonth);
    };

    refreshCalendarMonth();
    const intervalId = window.setInterval(refreshCalendarMonth, 30_000);
    window.addEventListener("focus", refreshCalendarMonth);
    window.addEventListener("pageshow", refreshCalendarMonth);
    document.addEventListener("visibilitychange", refreshCalendarMonth);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshCalendarMonth);
      window.removeEventListener("pageshow", refreshCalendarMonth);
      document.removeEventListener("visibilitychange", refreshCalendarMonth);
    };
  }, [signedIn]);

  const isOnline = useNetworkStatus();
  const {
    familyFilter, setFamilyFilter,
    familyAdvancedOpen, setFamilyAdvancedOpen,
    familyHousingFilter, setFamilyHousingFilter,
    expandedFamilyActions, setExpandedFamilyActions,
    selectedFamilyId, setSelectedFamilyId,
    familyForm, setFamilyForm,
    showFamilyForm, setShowFamilyForm,
    editingFamilyId, setEditingFamilyId,
    importRows, setImportRows,
    importErrors, setImportErrors,
    importDuplicateRows, setImportDuplicateRows,
    importFileName, setImportFileName,
    importing, setImporting,
  } = useFamilyManagementState();
  const {
    paymentSearch, setPaymentSearch,
    paymentMethodFilter, setPaymentMethodFilter,
    paymentPeriodFilter, setPaymentPeriodFilter,
    paymentTypeFilter, setPaymentTypeFilter,
    paymentFamilyPickerOpen, setPaymentFamilyPickerOpen,
    paymentFamilySearch, setPaymentFamilySearch,
    temporaryPaymentBillIds, setTemporaryPaymentBillIds,
    paymentForm, setPaymentForm,
    selectedPaymentBillIds, setSelectedPaymentBillIds,
    paymentAmounts, setPaymentAmounts,
    paymentConfirmOpen, setPaymentConfirmOpen,
    paymentSaving, setPaymentSaving,
    receipt, setReceipt,
    receiptOpen, setReceiptOpen,
  } = usePaymentManagementState();


  const {
    expandedDuesActions, setExpandedDuesActions,
    billSearch, setBillSearch,
    billStatusFilter, setBillStatusFilter,
    selectedBillingPeriodId, setSelectedBillingPeriodId,
    typeForm, setTypeForm,
    duesTypeSaving, setDuesTypeSaving,
    periodRecipients, setPeriodRecipients,
    periodForm, setPeriodForm,
    periodFeeRows, setPeriodFeeRows,
    selectedRecipients, setSelectedRecipients,
    showPeriodForm, setShowPeriodForm,
    selectedBillId, setSelectedBillId,
  } = useBillingManagementState();
  const {
    cashSearch, setCashSearch,
    cashTypeFilter, setCashTypeFilter,
    cashCategoryFilter, setCashCategoryFilter,
    reportMonth, setReportMonth,
    cashForm, setCashForm,
    cashFormOpen, setCashFormOpen,
    cashFiltersOpen, setCashFiltersOpen,
    selectedCashId, setSelectedCashId,
  } = useCashManagementState();
  const {
    exceptionSearch, setExceptionSearch,
    exceptionStatusFilter, setExceptionStatusFilter,
    exceptionForm, setExceptionForm,
  } = useExceptionManagementState();
  const {
    adminSearch, setAdminSearch,
    adminForm, setAdminForm,
    adminBusy, setAdminBusy,
  } = useAdminManagementState();
  const {
    families, setFamilies,
    periods, setPeriods,
    bills, setBills,
    cash, setCash,
    categories, setCategories,
    payments, setPayments,
    types, setTypes,
    exceptions, setExceptions,
    settings, setSettings,
    officers, setOfficers,
    adminUsers, setAdminUsers,
  } = usePortalDataState();
  const { familyName, familyCode, periodName, billForPayment } = usePortalLookups(families, periods, bills);

  const {
    settingsForm, setSettingsForm,
    officerForm, setOfficerForm,
  } = useSettingsManagementState();
  const { loadAdminUsers, createAdmin, resetAdminPassword, toggleAdminUser } = useAdminAccountManagement({
    role,
    adminForm,
    setAdminForm,
    adminBusy,
    setAdminBusy,
    setAdminUsers,
    setNotice,
    requestConfirmation,
  });





  useEffect(() => {
    if (!signedIn) setRole(null);
  }, [signedIn]);

  const { loadData } = usePortalDataLoader({
    supabase,
    setRole,
    setDatabaseConnected,
    setInitialDataReady,
    setLoading,
    setNotice,
    setExceptions,
    setFamilies,
    setPeriods,
    setBills,
    setCash,
    setCategories,
    setPayments,
    setTypes,
    setSettings,
    setSettingsForm,
    setOfficers,
    setOfficerForm,
    setPeriodRecipients,
    setSignedIn,
    setPassword,
    setAccountMenuOpen,
  });

  const { cancelReasonPayment, setCancelReasonPayment, cancelReasonDraft, setCancelReasonDraft, requestCancelPayment, submitCancelReason } = usePaymentCancellation({ supabase, role, payments, setNotice, requestConfirmation, loadData });
  const { saveDuesType, toggleDuesType, deleteDuesType } = useDuesTypeManagement({
    role, types, categories, typeForm, setTypeForm, duesTypeSaving, setDuesTypeSaving,
    setNotice, requestConfirmation, loadData,
  });
  const { saveException, toggleException } = useExceptionManagement({
    role,
    exceptions,
    families,
    exceptionForm,
    setExceptionForm,
    setNotice,
    requestConfirmation,
    loadData,
  });
  const { recordCash } = useCashTransaction({
    categories,
    cashForm,
    setCashForm,
    setCashFormOpen,
    setNotice,
    requestConfirmation,
    loadData,
  });

  useEffect(() => { if (signedIn) loadData(); }, [signedIn]);
  useEffect(() => { if (signedIn && role==="super_admin" && active==="Pengaturan") loadAdminUsers(); }, [signedIn,role,active]);

  const { addCategory, toggleCategory, updateCategory, deleteCategory } = useCashCategoryManagement({
    role,
    categories,
    categoryForm,
    setCategoryForm,
    setNotice,
    requestConfirmation,
    loadData,
  });


  const { signIn, saveMyProfile, requestSignOut } = useAccountActions({
    email,
    password,
    profileNameDraft,
    setProfileSaving,
    setNotice,
    setSignedIn,
    setRole,
    setPassword,
    setAccountName,
    setProfileNameDraft,
    setAccountMenuOpen,
    setSidebarOpen,
    setActive,
    setConfirmation,
    requestConfirmation,
  });
  const paidByBill = useMemo(() => calculatePaidByBill(payments), [payments]);
  const {
    selectedBills: selectedPaymentBills,
    selectedBill: selectedPaymentBill,
    selectedFamily: selectedPaymentFamily,
    selectedPeriod: selectedPaymentPeriod,
    selectedItems: selectedPaymentItems,
    selectedRemaining: selectedPaymentRemaining,
    selectedAmount: selectedPaymentAmount,
    selectedAfter: selectedPaymentAfter,
  } = useSelectedPayment({
    selectedBillIds: selectedPaymentBillIds,
    bills,
    families,
    periods,
    paidByBill,
    paymentAmounts,
    types,
  });

  const { recordPayment } = useRecordPayment({
    selectedPaymentItems,
    selectedPaymentBill,
    selectedPaymentFamily,
    selectedPaymentAmount,
    paymentForm,
    paymentSaving,
    setPaymentSaving,
    setPaymentForm,
    setSelectedPaymentBillIds,
    setPaymentAmounts,
    setPaymentConfirmOpen,
    setReceipt,
    setReceiptOpen,
    setNotice,
    familyName,
    loadData,
  });
  const { downloadReceiptPNG, shareReceiptWhatsApp, openPaymentReceipt } = usePaymentReceiptActions({
    receipt,
    setReceipt,
    setReceiptOpen,
    setNotice,
    payments,
    bills,
    families,
    periods,
    types,
  });
  const {
    selectedFamily,
    selectedFamilyBills,
    selectedFamilyPayments,
    selectedFamilyBilled,
    selectedFamilyPaid,
    selectedFamilyRemaining,
  } = useSelectedFamilySummary({
    families,
    bills,
    payments,
    paidByBill,
    selectedFamilyId,
  });

  const jakartaToday = getJakartaToday();
  const {
    totalIncome,
    totalExpense,
    opening,
    balance,
    financeMonths,
    maxTrend,
    incomeByCategory,
    expenseByCategory,
    reportMonths,
    reportCash,
    reportIncome,
    reportExpense,
    reportOpening,
    reportClosing,
    filteredCash,
  } = useCashPageData({
    cash,
    categories,
    currentMonth: calendarMonth,
    reportMonth,
    cashSearch,
    cashTypeFilter,
    cashCategoryFilter,
  });
  const { activeExceptionIds, filteredFamilies, activeFamilyCount, exceptionFamilyCount } =
    useFamilyPageData({
      families,
      exceptions,
      today: jakartaToday,
      search,
      statusFilter: familyFilter,
      housingFilter: familyHousingFilter,
    });
  const { remainingForBill } = useBillStatus({ paidByBill, today: jakartaToday });
  const {
    sortedPeriods: sortedBillingPeriods,
    activePeriods: activeBillingPeriods,
    selectedPeriod: selectedBillingPeriod,
    selectedPeriodIndex: selectedBillingPeriodIndex,
    selectedMonthPeriods: selectedBillingMonthPeriods,
    selectedMonthLabel: selectedBillingMonthLabel,
    billSummary,
    openPaymentBills,
    paymentStats,
    filteredBills,
  } = useBillingPageData({
    periods,
    selectedPeriodId: selectedBillingPeriodId,
    bills,
    payments,
    families,
    paidByBill,
    today: jakartaToday,
    billSearch,
    billStatusFilter,
  });

  const openPaymentFamilyPicker = () => {
    setTemporaryPaymentBillIds([...selectedPaymentBillIds]);
    setPaymentFamilySearch("");
    setPaymentFamilyPickerOpen(true);
  };

  const closePaymentFamilyPicker = () => {
    setTemporaryPaymentBillIds([...selectedPaymentBillIds]);
    setPaymentFamilyPickerOpen(false);
  };

  const toggleTemporaryPaymentFamily = (bill: Bill) => {
    const householdBills = openPaymentBills.filter(item =>
      item.id_kk === bill.id_kk &&
      Number(item.nominal_tagihan) > (paidByBill[item.id] || 0),
    );
    const householdIds = [...new Set(householdBills.map(item => item.id))];
    if (!householdIds.length) return;
    const isCurrentHousehold = temporaryPaymentBillIds.length === householdIds.length &&
      householdIds.every(id => temporaryPaymentBillIds.includes(id));
    setTemporaryPaymentBillIds(isCurrentHousehold ? [] : householdIds);
  };

  const confirmPaymentFamilyPicker = () => {
    const nextBills = openPaymentBills.filter(bill =>
      temporaryPaymentBillIds.includes(bill.id) &&
      Number(bill.nominal_tagihan) > (paidByBill[bill.id] || 0),
    );
    const nextIds = [...new Set(nextBills.map(bill => bill.id))];
    if (!nextIds.length) return;

    setSelectedPaymentBillIds(nextIds);
    setPaymentAmounts(current => {
      const updated = { ...current };
      selectedPaymentBillIds.forEach(id => { delete updated[id]; });
      nextBills.forEach(bill => {
        updated[bill.id] = String(Math.max(0, Number(bill.nominal_tagihan) - (paidByBill[bill.id] || 0)));
      });
      return updated;
    });
    setPaymentForm(current => ({ ...current, billId: String(nextIds[0]), amount: "" }));
    setReceipt(null);
    setReceiptOpen(false);
    setPaymentConfirmOpen(false);
    setTemporaryPaymentBillIds(nextIds);
    setPaymentFamilyPickerOpen(false);
  };
  const resetSelectedPaymentFamily = () => {
    setSelectedPaymentBillIds([]);
    setPaymentAmounts({});
    setPaymentForm(current => ({ ...current, billId: "", amount: "" }));
    setPaymentFamilySearch("");
    setPaymentFamilyPickerOpen(false);
    setReceipt(null);
    setReceiptOpen(false);
    setPaymentConfirmOpen(false);
  };

  const onToggleSelectedPaymentBill = (bill: Bill) => {
    const isSelected = selectedPaymentBillIds.includes(bill.id);
    const nextIds = isSelected
      ? selectedPaymentBillIds.filter(id => id !== bill.id)
      : [...selectedPaymentBillIds, bill.id];
    setSelectedPaymentBillIds(nextIds);
    setPaymentAmounts(current => {
      const updated = { ...current };
      if (isSelected) {
        delete updated[bill.id];
      } else {
        updated[bill.id] = String(remainingForBill(bill));
      }
      return updated;
    });
    setPaymentForm(current => ({
      ...current,
      billId: String(nextIds[0] || ""),
      amount: "",
    }));
    setReceipt(null);
    setReceiptOpen(false);
  };

  const { filteredAdminUsers, filteredExceptions } = useAdminPageData({
    adminUsers,
    adminSearch,
    exceptions,
    families,
    exceptionSearch,
    exceptionStatusFilter,
  });
  const exportReportPdf = async () => {
    const { exportCashReportPdf } = await import("./services/reportPdfService");
    await exportCashReportPdf({
      reportCash, reportMonth, reportOpening, reportIncome, reportExpense, reportClosing,
      settings, officers, categories, cashDisplayDescription,
    });
  };

  const filteredPayments = usePaymentHistoryData({
    payments,
    bills,
    families,
    periods,
    types,
    search: paymentSearch,
    methodFilter: paymentMethodFilter,
    periodFilter: paymentPeriodFilter,
    typeFilter: paymentTypeFilter,
  });


  const { startEditFamily, deleteFamily, addFamily, resetFamilyForm } = useFamilyManagementActions({
    role,
    familyForm,
    setFamilyForm,
    editingFamilyId,
    setEditingFamilyId,
    setShowFamilyForm,
    setNotice,
    requestConfirmation,
    loadData,
  });

const resetFamilyFilters = () => { setSearch(""); setFamilyFilter("semua"); setFamilyHousingFilter("semua"); };
  const addFamilyFromEmptyState = resetFamilyForm;

  const { exportFamilyCSV } = useFamilyExportActions(filteredFamilies);
  const { reviewPayment } = useReviewPayment({
    selectedPaymentItems,
    paymentDate: paymentForm.date,
    setNotice,
    setPaymentConfirmOpen,
  });

  const { saveSettings } = useSaveRtSettings({
    supabase,
    role,
    settingsForm,
    officerForm,
    setNotice,
    requestConfirmation,
    loadData,
  });

  const { downloadFamilyTemplate, previewFamilyExcel } = useFamilyImportPreview({
    families,
    setImportFileName,
    setImportRows,
    setImportErrors,
    setImportDuplicateRows,
  });

  const { importFamilyRows } = useFamilyImport({
    role,
    importRows,
    importErrors,
    importFileName,
    importing,
    setImporting,
    setImportRows,
    setImportErrors,
    setImportDuplicateRows,
    setImportFileName,
    setNotice,
    requestConfirmation,
    loadData,
  });

  const { closePeriod, issuePeriod } = usePeriodActions({
    periods,
    periodRecipients,
    setNotice,
    requestConfirmation,
    loadData,
  });

  const { createPeriod } = useCreatePeriod({
    periodForm, periodFeeRows, selectedRecipients, types,
    setPeriodForm, setPeriodFeeRows, setSelectedRecipients, setShowPeriodForm,
    setNotice, loadData,
  });

  const { cashPaymentInfo, cashDisplayDescription } = useCashPaymentDisplay({
    payments,
    bills,
    families,
    periods,
    types,
    categories,
  });

  if (!sessionReady || (signedIn && !initialDataReady)) return <PortalLoadingScreen message={!sessionReady ? "Memeriksa sesi masuk..." : "Menyiapkan portal dan menyinkronkan data..."} />;
  if (!signedIn) return <LoginPage
    email={email}
    password={password}
    notice={notice?.type === "error" ? notice.text : null}
    onEmailChange={setEmail}
    onPasswordChange={setPassword}
    onSubmit={signIn}
  />;

  const renderTable = (headers:string[], rows:React.ReactNode) => <DataTable headers={headers} rows={rows} />;

  return <div className="app-shell" onInvalidCapture={(event)=>{event.preventDefault();const form=(event.target as HTMLElement).closest("form");form?.classList.add("validation-attempted");}} onChangeCapture={(event)=>{const form=(event.target as HTMLElement).closest("form") as HTMLFormElement|null;if(form&&form.checkValidity())form.classList.remove("validation-attempted");}}>
    {sidebarOpen&&<button className="scrim" aria-label="Tutup menu" onClick={()=>setSidebarOpen(false)}/>}
    <PortalSidebar open={sidebarOpen} active={active} role={role} onClose={()=>setSidebarOpen(false)} onNavigate={target=>{setActive(target);setSearch("");setSidebarOpen(false);}} onSignOut={requestSignOut} />
    <main className="main-area">
      <Topbar active={active} loading={loading} databaseConnected={databaseConnected} noticeType={notice?.type} accountMenuOpen={accountMenuOpen} accountName={accountName} role={role} onOpenSidebar={()=>setSidebarOpen(true)} onRefresh={loadData} onToggleAccountMenu={()=>setAccountMenuOpen(value=>!value)} onNavigate={(target)=>{setActive(target);setAccountMenuOpen(false);}} onSignOut={requestSignOut} />
      <div className="content">
        {notice&&<NoticeToast notice={notice} onDismiss={()=>setNotice(null)} /> }
        <ActionDialogs cancelReasonPayment={cancelReasonPayment} cancelReasonDraft={cancelReasonDraft} onCancelReasonChange={setCancelReasonDraft} onCancelReasonClose={()=>{setCancelReasonPayment(null);setCancelReasonDraft("");}} onSubmitCancelReason={submitCancelReason} confirmation={confirmation} onCloseConfirmation={()=>setConfirmation(null)} onConfirmAction={(action)=>{setConfirmation(null);void Promise.resolve().then(action).catch((error: unknown)=>{setNotice({type:"error",text:error instanceof Error ? "Tindakan gagal: "+error.message : "Terjadi kesalahan saat menjalankan tindakan. Silakan coba lagi."});});}} />
        <Suspense fallback={<div className="panel" role="status" aria-live="polite">Memuat halaman...</div>}>
        {active==="Lainnya"&&<MobileMoreMenu role={role} onNavigate={(target)=>{setActive(target);setSearch("");if(target==="Kategori Kas")setSidebarOpen(false);}} onSignOut={requestSignOut} />}
        {active==="Pengumuman"&&<PengumumanPage />}
        {active==="Kategori Kas"&&role==="super_admin"&&<CategoryManagementPage categories={categories} categoryForm={categoryForm} setCategoryForm={setCategoryForm} onAddCategory={addCategory} onToggleCategory={toggleCategory} onUpdateCategory={updateCategory} onDeleteCategory={deleteCategory} renderTable={renderTable} />}
        {active==="Dashboard"&&<DashboardPage
          accountName={accountName}
          isOnline={isOnline}
          loading={loading}
          onRefresh={loadData}
          balance={balance}
          totalIncome={totalIncome}
          totalExpense={totalExpense}
          familyCount={families.length}
          databaseConnected={databaseConnected}
          financeMonths={financeMonths}
          maxTrend={maxTrend}
          incomeByCategory={incomeByCategory}
          expenseByCategory={expenseByCategory}
          cash={cash}
          cashDisplayDescription={cashDisplayDescription}
          onViewCash={()=>setActive("Buku Kas")}
          onNavigate={setActive}
        />}
        {active==="Data Keluarga"&&<FamilyManagementPage
          role={role}
          search={search}
          onSearchChange={setSearch}
          advancedOpen={familyAdvancedOpen}
          onToggleAdvanced={() => setFamilyAdvancedOpen(value => !value)}
          familyFilter={familyFilter}
          onFamilyFilterChange={setFamilyFilter}
          housingFilter={familyHousingFilter}
          onHousingFilterChange={setFamilyHousingFilter}
          onDownloadTemplate={downloadFamilyTemplate}
          onPreviewImport={previewFamilyExcel}
          onExport={exportFamilyCSV}
          onAdd={() => {
            setEditingFamilyId(null);
            setFamilyForm({nama_kepala_keluarga:"",blok:"",no_rumah:"",no_hp:"",jenis_hunian:"tetap",jumlah_anggota:"1",catatan:""});
            setShowFamilyForm(!showFamilyForm);
          }}
          importFileName={importFileName}
          importRows={importRows}
          importErrors={importErrors}
          importDuplicateRows={importDuplicateRows}
          importing={importing}
          onCloseImport={() => { setImportRows([]); setImportErrors([]); setImportDuplicateRows([]); setImportFileName(""); }}
          onImport={importFamilyRows}
          renderTable={renderTable}
          showFamilyForm={showFamilyForm}
          editingFamily={editingFamilyId !== null}
          familyForm={familyForm}
          onFamilyFieldChange={(field, value) => setFamilyForm(current => ({...current,[field]:value}))}
          onFamilySubmit={addFamily}
          onFamilyCancel={() => { setShowFamilyForm(false); setEditingFamilyId(null); }}
          families={families}
          filteredFamilies={filteredFamilies}
          activeExceptionIds={activeExceptionIds}
          expandedFamilyActions={expandedFamilyActions}
          onExpandedFamilyActionsChange={setExpandedFamilyActions}
          onSelectFamily={setSelectedFamilyId}
          onEditFamily={startEditFamily}
          onDeleteFamily={deleteFamily}
          onAddFamily={addFamilyFromEmptyState}
          onResetFilters={resetFamilyFilters}
          activeFamilyCount={activeFamilyCount}
          exceptionFamilyCount={exceptionFamilyCount}
          selectedFamily={selectedFamily}
          selectedFamilyBills={selectedFamilyBills}
          selectedFamilyPayments={selectedFamilyPayments}
          selectedFamilyBilled={selectedFamilyBilled}
          selectedFamilyPaid={selectedFamilyPaid}
          selectedFamilyRemaining={selectedFamilyRemaining}
          paidByBill={paidByBill}
          periodName={periodName}
          remainingForBill={remainingForBill}
          onCloseDetail={() => setSelectedFamilyId(null)}
        />}
        {active==="Iuran & Tagihan"&&(
  showPeriodForm ? (
    <section className="billing-period-form-page" aria-label="Formulir buat periode tagihan">
      <div className="billing-period-page-heading">
        <PageHeading icon={CalendarDays} title="Buat Periode Tagihan" description="Atur periode dan jenis iuran." />
      </div>
      {/* Production form now uses V2. The legacy BillingPeriodForm component remains in src/components/BillingPeriodForm.tsx as a rollback/reference copy. */}
      <BillingPeriodFormV2 open={showPeriodForm} periodForm={periodForm} periodFeeRows={periodFeeRows} selectedRecipients={selectedRecipients} families={families} types={types} onPeriodFormChange={setPeriodForm} onPeriodFeeRowsChange={setPeriodFeeRows} onSelectedRecipientsChange={setSelectedRecipients} onSubmit={createPeriod} onClose={() => setShowPeriodForm(false)} />
    </section>
  ) : (
    <>
      <BillingPageHeader activeTab={billingTab} onTabChange={setBillingTab} />
      {role && (
        <button
          type="button"
          className="primary-small billing-create-period"
          onClick={() => setShowPeriodForm(true)}
          style={{ width: "100%", justifyContent: "center", minHeight: 48, margin: "0 0 16px" }}
        >
          <Plus size={16}/> Buat Periode
        </button>
      )}
      {billingTab==="periode"&&<>
        <section className="billing-period-workspace" aria-label="Pengelolaan periode tagihan">
          <div className="billing-period-workspace-heading">
            <div className="billing-section-title"><span className="billing-section-icon"><CalendarDays size={20}/></span><div><h3>Ringkasan Periode</h3><p>Informasi periode tagihan</p></div></div>
          </div>
          <BillingPeriodWorkspace
            role={role}
            selectedPeriod={selectedBillingPeriod}
            selectedPeriodIndex={selectedBillingPeriodIndex}
            sortedPeriods={sortedBillingPeriods}
            selectedMonthLabel={selectedBillingMonthLabel}
            selectedMonthPeriods={selectedBillingMonthPeriods}
            types={types}
            periodRecipients={periodRecipients}
            activePeriodCount={activeBillingPeriods.length}
            totalPeriodCount={periods.length}
            onSelectPeriod={setSelectedBillingPeriodId}
            onCreatePeriod={() => setShowPeriodForm(true)}
            onIssuePeriod={issuePeriod}
            onClosePeriod={closePeriod}
            formatMoney={money}
            formatDate={dateID}
          />
        </section>
        <BillingOverviewCards summary={billSummary} />
        <BillingListPanel><BillingListToolbar search={billSearch} onSearchChange={setBillSearch} statusFilter={billStatusFilter} onStatusFilterChange={setBillStatusFilter} /><div className="billing-table-desktop">{filteredBills.length===0?<BillingEmptyState hasBills={bills.length>0} onReset={()=>{setBillSearch("");setBillStatusFilter("semua");}} />:renderTable(["Kode KK","Nama Keluarga","Rincian Jenis Iuran","Total Tagihan","Terbayar","Sisa","Status"],groupBillsByFamily(filteredBills).map(group=>{const nominal=group.bills.reduce((sum,item)=>sum+Number(item.nominal_tagihan),0);const paid=group.bills.reduce((sum,item)=>sum+(paidByBill[item.id]||0),0);const remaining=Math.max(0,nominal-paid);const overdue=group.bills.some(item=>Math.max(0,Number(item.nominal_tagihan)-(paidByBill[item.id]||0))>0&&Boolean(item.tanggal_jatuh_tempo)&&item.tanggal_jatuh_tempo!<jakartaToday);const status=remaining===0?"Lunas":overdue?"Terlambat":paid>0?"Bayar sebagian":"Belum bayar";return <tr key={group.id_kk}><td>{familyCode(group.id_kk,String(group.id_kk))}</td><td>{familyName(group.id_kk)}</td><td>{group.bills.map(item=>periodName(item.periode_iuran_id)).join(", ")}</td><td>{money(nominal)}</td><td>{money(paid)}</td><td>{money(remaining)}</td><td><span className={"status-pill "+(status==="Lunas"?"payment-paid":status==="Bayar sebagian"?"payment-partial":status==="Terlambat"?"payment-overdue":"payment-unpaid")}>{status}</span></td></tr>}))}</div><div className="billing-cards-mobile">{filteredBills.length===0?<BillingEmptyState hasBills={bills.length>0} onReset={()=>{setBillSearch("");setBillStatusFilter("semua");}} />:groupBillsByFamily(filteredBills).map(group=><BillingFamilyPeriodCard key={group.id_kk} bills={group.bills} familyName={familyName(group.id_kk)} familyCode={familyCode(group.id_kk)} periods={periods} paidByBill={paidByBill} today={jakartaToday} onOpenBill={setSelectedBillId} />)}</div></BillingListPanel>
      </>}
      {billingTab==="jenis"&&<>
        <DuesTypeManagementPanel role={role} typeForm={typeForm} types={types} categories={categories} periods={periods} duesTypeSaving={duesTypeSaving} expandedDuesActions={expandedDuesActions} onTypeFormChange={setTypeForm} onExpandedActionsChange={setExpandedDuesActions} onSubmit={saveDuesType} onToggle={toggleDuesType} onDelete={deleteDuesType} buildCode={buildDuesCode} renderTable={renderTable} />
      </>}
    </>
  )
)}

        {active==="Pembayaran"&&<><PageHeading icon={WalletCards} title="Pembayaran" description="Catat dan pantau pembayaran iuran warga"/><PaymentOverviewCards transactionCount={paymentStats.count} totalIncome={paymentStats.income} paidHouseholds={paymentStats.paid} formatMoney={money} /><PaymentWorkspaceTabs
          entryContent={<>
            <PaymentEntryPanel
          paymentForm={paymentForm}
          selectedPaymentBill={selectedPaymentBill}
          selectedPaymentBills={selectedPaymentBills}
          selectedPaymentFamily={selectedPaymentFamily ?? null}
          selectedPaymentPeriod={selectedPaymentPeriod ?? null}
          selectedPaymentItems={selectedPaymentItems}
          paymentBillOptions={selectedPaymentBill ? openPaymentBills.filter(bill => bill.id_kk === selectedPaymentBill.id_kk) : []}
          periods={periods}
          types={types}
          paidByBill={paidByBill}
          paymentAmounts={paymentAmounts}
          selectedPaymentAmount={selectedPaymentAmount}
          selectedPaymentRemaining={selectedPaymentRemaining}
          onPaymentFormChange={setPaymentForm}
          onOpenFamilyPicker={openPaymentFamilyPicker}
          onResetSelectedFamily={resetSelectedPaymentFamily}
          onPaymentAmountChange={(billId, value) => setPaymentAmounts(current => ({ ...current, [billId]: value }))}
          onToggleSelectedBill={onToggleSelectedPaymentBill}
          onSubmit={reviewPayment}
        />
          </>}
          historyContent={<PaymentHistoryPanel
          toolbar={<PaymentHistoryToolbar filteredCount={groupPaymentHistory(filteredPayments).length} totalCount={groupPaymentHistory(payments).length} paymentTypeFilter={paymentTypeFilter} onPaymentTypeFilterChange={setPaymentTypeFilter} paymentSearch={paymentSearch} onPaymentSearchChange={setPaymentSearch} paymentPeriodFilter={paymentPeriodFilter} onPaymentPeriodFilterChange={setPaymentPeriodFilter} paymentMethodFilter={paymentMethodFilter} onPaymentMethodFilterChange={setPaymentMethodFilter} periods={periods} bills={bills} payments={payments} />}
          desktopContent={renderTable(["Tanggal","Keluarga","Periode","Nominal","Metode","Status","Kwitansi"],groupPaymentHistory(filteredPayments).map(group=>{const p=group[0];const bill=billForPayment(p.tagihan_iuran_id);const batch=Boolean(p.batch_id);return <PaymentHistoryDesktopRow key={batch?`batch-${p.batch_id}`:p.id} payments={group} familyName={bill?familyName(bill.id_kk):"—"} periodName={bill?periodName(bill.periode_iuran_id):"—"} canCancel={role==="super_admin"&&String(p.status_pembayaran||"").toLowerCase()==="tercatat"} onViewReceipt={()=>openPaymentReceipt(p)} onCancel={()=>requestCancelPayment(p)} />}))}
          mobileContent={groupPaymentHistory(filteredPayments).length===0?<p className="muted small">Tidak ada pembayaran yang cocok dengan pencarian atau metode.</p>:groupPaymentHistory(filteredPayments).map(group=>{const p=group[0];const bill=billForPayment(p.tagihan_iuran_id);const paymentPeriod=bill?periods.find(item=>item.id===bill.periode_iuran_id):undefined;const periodLabel=paymentPeriod?.tanggal_mulai?new Date(`${paymentPeriod.tanggal_mulai}T00:00:00`).toLocaleDateString("id-ID",{month:"long",year:"numeric"}):"—";const itemized = group.reduce<{name:string;amount:number}[]>((items,payment)=>{const itemBill=billForPayment(payment.tagihan_iuran_id);const itemPeriod=itemBill?periods.find(item=>item.id===itemBill.periode_iuran_id):undefined;const itemType=itemPeriod?types.find(item=>item.id===itemPeriod.jenis_iuran_id):undefined;const name=itemType?.nama_iuran||"Jenis iuran";const existing=items.find(item=>item.name===name);if(existing)existing.amount+=Number(payment.nominal_bayar||0);else items.push({name,amount:Number(payment.nominal_bayar||0)});return items;},[]);return <PaymentHistoryMobileCard key={p.batch_id?`batch-${p.batch_id}`:p.id} payments={group} familyName={bill?familyName(bill.id_kk):"Keluarga"} periodName={periodLabel} items={itemized} canCancel={role==="super_admin"&&String(p.status_pembayaran||"").toLowerCase()==="tercatat"} onViewReceipt={()=>openPaymentReceipt(p)} onCancel={()=>requestCancelPayment(p)} />})}
        />}
        />
        <PaymentFamilyPicker
          open={paymentFamilyPickerOpen}
          bills={openPaymentBills.filter(bill => [familyName(bill.id_kk), familyCode(bill.id_kk, ""), periodName(bill.periode_iuran_id)].join(" ").toLowerCase().includes(paymentFamilySearch.trim().toLowerCase()))}
          families={families}
          periods={periods}
          selectedBillIds={temporaryPaymentBillIds}
          search={paymentFamilySearch}
          onSearchChange={setPaymentFamilySearch}
          onClose={closePaymentFamilyPicker}
          onConfirm={confirmPaymentFamilyPicker}
          onToggleBill={toggleTemporaryPaymentFamily}
          remainingAmount={remainingForBill}
          paymentStatus={bill => getPaymentPickerStatus(bill, paidByBill[bill.id] || 0, jakartaToday)}
          isDisabled={bill => selectedPaymentBills.length > 0 && selectedPaymentBills[0].id_kk !== bill.id_kk && !selectedPaymentBillIds.includes(bill.id)}
          formatMoney={money}
        /><PaymentConfirmationModal open={paymentConfirmOpen} selectedPaymentBill={selectedPaymentBill} selectedPaymentFamily={selectedPaymentFamily ?? null} selectedPaymentPeriod={selectedPaymentPeriod ?? null} items={selectedPaymentItems} remaining={selectedPaymentRemaining} amount={selectedPaymentAmount} after={selectedPaymentAfter} paymentForm={paymentForm} paymentSaving={paymentSaving} formatMoney={money} formatDate={dateID} onClose={()=>setPaymentConfirmOpen(false)} onSave={recordPayment} /><PaymentReceiptModal receipt={receipt} open={receiptOpen} onClose={()=>setReceiptOpen(false)} formatMoney={money} formatDate={dateID} onDownload={downloadReceiptPNG} onShare={shareReceiptWhatsApp} />
        </>}

        {active==="Buku Kas"&&<CashManagementPage cash={cash} categories={categories} role={role} balance={balance} opening={opening} totalIncome={totalIncome} totalExpense={totalExpense} filteredCash={filteredCash} cashSearch={cashSearch} cashTypeFilter={cashTypeFilter} cashCategoryFilter={cashCategoryFilter} cashFiltersOpen={cashFiltersOpen} cashFormOpen={cashFormOpen} cashForm={cashForm} selectedCashId={selectedCashId} cashDisplayDescription={cashDisplayDescription} renderTable={renderTable} onCashSearchChange={setCashSearch} onCashTypeFilterChange={setCashTypeFilter} onCashCategoryFilterChange={setCashCategoryFilter} onCashFiltersOpenChange={setCashFiltersOpen} onCashFormOpenChange={setCashFormOpen} onCashFormChange={setCashForm} onCashSubmit={recordCash} onSelectedCashChange={setSelectedCashId} />}
        {active==="Pengecualian Iuran"&&<ExceptionManagementPage role={role} exceptionForm={exceptionForm} families={families} exceptionSearch={exceptionSearch} exceptionStatusFilter={exceptionStatusFilter} filteredExceptions={filteredExceptions} familyName={familyName} onFormChange={setExceptionForm} onSave={saveException} onSearchChange={setExceptionSearch} onStatusFilterChange={setExceptionStatusFilter} onToggle={toggleException} renderTable={renderTable} />}

        {active==="Laporan"&&<FinancialReportPage reportMonth={reportMonth} reportMonths={reportMonths} reportCash={reportCash} reportOpening={reportOpening} reportIncome={reportIncome} reportExpense={reportExpense} reportClosing={reportClosing} settings={settings} officers={officers} categories={categories} cashDisplayDescription={cashDisplayDescription} onMonthChange={setReportMonth} onExportPdf={exportReportPdf}/ >}

        {active==="Profil Akun"&&<AccountProfilePage role={role ?? ""} accountName={accountName} profileNameDraft={profileNameDraft} profileSaving={profileSaving} onProfileNameChange={setProfileNameDraft} onSubmit={saveMyProfile} />}
        {active==="Peran & Akses"&&<AccountAccessPage role={role ?? ""} />}
        {active==="Pengaturan"&&<SettingsPage role={role} admin={{adminForm,adminBusy,adminSearch,adminUsers,filteredAdminUsers,onAdminFormChange:setAdminForm,onAdminSearchChange:setAdminSearch,onCreate:createAdmin,onLoad:loadAdminUsers,onResetPassword:resetAdminPassword,onToggleActive:toggleAdminUser}} identity={{role,settings,officers,settingsForm,officerForm,onSettingsFormChange:setSettingsForm,onOfficerFormChange:setOfficerForm,onSubmit:saveSettings}} />}
        </Suspense>
        <SelectedBillDetailOverlay selectedBillId={selectedBillId} bills={bills} periods={periods} families={families} payments={payments} paidByBill={paidByBill} today={jakartaToday} remainingForBill={remainingForBill} onClose={()=>setSelectedBillId(null)} onDownloadReceipt={openPaymentReceipt} /><SelectedCashDetailOverlay cash={cash.find(item=>item.id===selectedCashId)||null} categoryName={categories.find(category=>category.id===cash.find(item=>item.id===selectedCashId)?.kategori_id)?.nama_kategori||"—"} paymentInfo={cash.find(item=>item.id===selectedCashId)?cashPaymentInfo(cash.find(item=>item.id===selectedCashId)!):null} onClose={()=>setSelectedCashId(null)} /><footer>Portal Digital RT 02 RW 03 <span>·</span> Sistem administrasi dan keuangan RT</footer>
      </div>
    </main>
    <MobileBottomNav active={active} onNavigate={(target)=>{setActive(target);setSearch("");setSidebarOpen(false);}} />
  </div>;
}
export default App;