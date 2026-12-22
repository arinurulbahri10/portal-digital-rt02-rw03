import { useState } from "react";

/**
 * Owns exception-management UI state.
 * Exception rules, validation, and database operations remain in their existing layers.
 */
export function useExceptionManagementState() {
  const [exceptionSearch, setExceptionSearch] = useState("");
  const [exceptionStatusFilter, setExceptionStatusFilter] = useState("semua");
  const [exceptionForm, setExceptionForm] = useState({
    id_kk: "",
    jenis_perlakuan: "nominal_khusus",
    nominal_khusus: "",
    alasan: "",
    berlaku_mulai: "2027-01-01",
    berlaku_sampai: "",
  });

  return {
    exceptionSearch,
    setExceptionSearch,
    exceptionStatusFilter,
    setExceptionStatusFilter,
    exceptionForm,
    setExceptionForm,
  };
}
