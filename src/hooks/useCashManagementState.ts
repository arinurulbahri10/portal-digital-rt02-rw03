import { useState } from "react";

/**
 * Owns cash ledger and report filter/form UI state.
 * Cash transaction rules and database operations remain in their existing layers.
 */
export function useCashManagementState() {
  const [cashSearch, setCashSearch] = useState("");
  const [cashTypeFilter, setCashTypeFilter] = useState("semua");
  const [cashCategoryFilter, setCashCategoryFilter] = useState("semua");
  const [reportMonth, setReportMonth] = useState("semua");
  const [cashForm, setCashForm] = useState({ transactionType: "pemasukan" as "pemasukan" | "pengeluaran" | "saldo_awal", categoryId: "", amount: "", date: "2027-01-01", method: "tunai", note: "" });
  const [cashFormOpen, setCashFormOpen] = useState(false);
  const [cashFiltersOpen, setCashFiltersOpen] = useState(true);
  const [selectedCashId, setSelectedCashId] = useState<number | null>(null);

  return {
    cashSearch, setCashSearch,
    cashTypeFilter, setCashTypeFilter,
    cashCategoryFilter, setCashCategoryFilter,
    reportMonth, setReportMonth,
    cashForm, setCashForm,
    cashFormOpen, setCashFormOpen,
    cashFiltersOpen, setCashFiltersOpen,
    selectedCashId, setSelectedCashId,
  };
}
