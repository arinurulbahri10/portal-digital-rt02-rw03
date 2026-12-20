import { useState } from "react";

/**
 * Owns dues, billing-period, and bill-selection UI state.
 * Billing calculations, validation, and database operations remain in their existing layers.
 */
export function useBillingManagementState() {
  const [expandedDuesActions, setExpandedDuesActions] = useState<number | null>(null);
  const [billSearch, setBillSearch] = useState("");
  const [billStatusFilter, setBillStatusFilter] = useState("semua");
  const [selectedBillingPeriodId, setSelectedBillingPeriodId] = useState<number | null>(null);
  const [typeForm, setTypeForm] = useState({
    nama_iuran: "", kode_iuran: "", kategori: "insidental", frekuensi: "sekali",
    kategori_kas_id: "", deskripsi: "", editingId: null as number | null,
  });
  const [duesTypeSaving, setDuesTypeSaving] = useState(false);
  const [periodRecipients, setPeriodRecipients] = useState<Record<number, number[]>>({});
  const [periodForm, setPeriodForm] = useState({
    jenis_iuran_id: "", kode_periode: "", nama_periode: "", nominal: "",
    tanggal_mulai: "2027-01-01", tanggal_akhir: "2027-01-31",
    tanggal_jatuh_tempo: "2027-01-10", target_penerima: "semua_kk",
  });
  const [periodFeeRows, setPeriodFeeRows] = useState([
    { jenis_iuran_id: "", kode_periode: "", nama_periode: "", nominal: "" },
  ]);
  const [selectedRecipients, setSelectedRecipients] = useState<number[]>([]);
  const [showPeriodForm, setShowPeriodForm] = useState(false);
  const [selectedBillId, setSelectedBillId] = useState<number | null>(null);

  return {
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
  };
}
