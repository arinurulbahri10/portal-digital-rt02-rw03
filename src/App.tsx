import {
  useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
WalletCards, CalendarDays, Plus
} from "lucide-react";
import { supabase } from "./lib/supabase";
import { useAccountActions } from "./hooks/useAccountActions";
import { FAMILY_EXCEL_HEADERS } from "./constants/imports";
import { NoticeToast } from "./components/NoticeToast";
import { DataTable } from "./components/DataTable";
import { AccountProfilePage } from "./components/AccountProfilePage";
import { AccountAccessPage } from "./components/AccountAccessPage";
import { LoginPage } from "./components/LoginPage";
import { PortalLoadingScreen } from "./components/PortalLoadingScreen";
import { ActionDialogs } from "./components/ActionDialogs";
import { FamilyManagementPage } from "./components/FamilyManagementPage";
import { DashboardPage } from "./components/DashboardPage";
import { SettingsPage } from "./components/SettingsPage";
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
import { PageHeading } from "./components/PageHeading";
import { CategoryManagementPage } from "./components/CategoryManagementPage";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { MobileMoreMenu } from "./components/MobileMoreMenu";
import { Topbar } from "./components/Topbar";

import type { Role, Family, Period, Bill, Cash, Category, Payment, Exception } from "./types";
import { money, dateID } from "./utils/format";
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
import { fetchPortalData } from "./services/portalDataService";

import { useRecordPayment } from "./hooks/useRecordPayment";
import { usePaymentReceiptActions } from "./hooks/usePaymentReceiptActions";

import { useCashCategoryManagement } from "./hooks/useCashCategoryManagement";
import { useAdminAccountManagement } from "./hooks/useAdminAccountManagement";
import { useDuesTypeManagement } from "./hooks/useDuesTypeManagement";
import { useExceptionManagement } from "./hooks/useExceptionManagement";
import { useCashTransaction } from "./hooks/useCashTransaction";
import { usePeriodActions } from "./hooks/usePeriodActions";
import { useFamilyImport } from "./hooks/useFamilyImport";