import { useState } from "react";
import type { ImportRow } from "../types";

/**
 * Owns the UI and form state for the family management feature.
 * Database operations and business rules remain in the service layer/App.
 */
export function useFamilyManagementState() {
  const [familyFilter, setFamilyFilter] = useState<"semua" | "aktif" | "pengecualian">("semua");
  const [familyAdvancedOpen, setFamilyAdvancedOpen] = useState(false);
  const [familyHousingFilter, setFamilyHousingFilter] = useState("semua");
  const [expandedFamilyActions, setExpandedFamilyActions] = useState<string | null>(null);
  const [selectedFamilyId, setSelectedFamilyId] = useState<number | null>(null);
  const [familyForm, setFamilyForm] = useState({
    nama_kepala_keluarga: "",
    blok: "",
    no_rumah: "",
    no_hp: "",
    jenis_hunian: "tetap",
    jumlah_anggota: "1",
    catatan: "",
  });
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [editingFamilyId, setEditingFamilyId] = useState<string | null>(null);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importDuplicateRows, setImportDuplicateRows] = useState<string[]>([]);
  const [importFileName, setImportFileName] = useState("");
  const [importing, setImporting] = useState(false);

  return {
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
  };
}
