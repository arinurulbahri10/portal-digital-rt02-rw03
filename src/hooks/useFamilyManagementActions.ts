import type { Dispatch, FormEvent, SetStateAction } from "react";
import { supabase } from "../lib/supabase";
import type { Family, Notice, Role } from "../types";
import { deleteFamilyRecord, fetchFamilyDuplicateCandidates, saveFamilyRecord } from "../services/familyService";
import { buildFamilyPayload, getFamilyHouseNumberError, isLikelyDuplicateFamily } from "../utils/family";

type FamilyForm = {
  nama_kepala_keluarga: string;
  blok: string;
  no_rumah: string;
  no_hp: string;
  jenis_hunian: string;
  jumlah_anggota: string;
  catatan: string;
};

type ConfirmationConfig = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type Props = {
  role: Role | null;
  familyForm: FamilyForm;
  setFamilyForm: Dispatch<SetStateAction<FamilyForm>>;
  editingFamilyId: string | null;
  setEditingFamilyId: Dispatch<SetStateAction<string | null>>;
  setShowFamilyForm: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  requestConfirmation: (config: ConfirmationConfig) => void;
  loadData: () => Promise<void>;
};

const emptyFamilyForm: FamilyForm = {
  nama_kepala_keluarga: "",
  blok: "",
  no_rumah: "",
  no_hp: "",
  jenis_hunian: "tetap",
  jumlah_anggota: "1",
  catatan: "",
};

export function useFamilyManagementActions({
  role,
  familyForm,
  setFamilyForm,
  editingFamilyId,
  setEditingFamilyId,
  setShowFamilyForm,
  setNotice,
  requestConfirmation,
  loadData,
}: Props) {
  function startEditFamily(family: Family) {
    if (role !== "super_admin" && role !== "sekretaris") return;
    setEditingFamilyId(family.id);
    setFamilyForm({
      nama_kepala_keluarga: family.nama_kepala_keluarga,
      blok: family.blok || "",
      no_rumah: family.no_rumah || "",
      no_hp: family.no_hp || "",
      jenis_hunian: family.jenis_hunian,
      jumlah_anggota: String(family.jumlah_anggota),
      catatan: family.catatan || "",
    });
    setShowFamilyForm(true);
  }

  async function deleteFamily(id: string, name: string) {
    if (!supabase || role !== "super_admin") return;
    const db = supabase;
    requestConfirmation({
      title: "Hapus Data Keluarga?",
      message: "Data keluarga atas nama " + name + " akan dihapus. Penghapusan tidak dapat dilakukan jika data sudah terkait tagihan atau transaksi.",
      confirmLabel: "Ya, Hapus Data",
      tone: "danger",
      onConfirm: async () => {
        const { error } = await deleteFamilyRecord(db, id);
        if (error) {
          setNotice({ type: "error", text: "Data tidak dapat dihapus: " + error.message });
          return;
        }
        setNotice({ type: "success", text: "Data keluarga berhasil dihapus." });
        loadData();
      },
    });
  }

  async function addFamily(event: FormEvent) {
    event.preventDefault();
    if (!supabase || (role !== "super_admin" && role !== "sekretaris")) return;
    const client = supabase;
    const namaKepalaKeluarga = familyForm.nama_kepala_keluarga.trim();
    if (!namaKepalaKeluarga) {
      setNotice({ type: "error", text: "Nama Kepala Keluarga wajib diisi." });
      return;
    }
    const nomorRumah = familyForm.no_rumah.trim();
    const houseNumberError = getFamilyHouseNumberError(nomorRumah);
    if (houseNumberError) {
      setNotice({ type: "error", text: houseNumberError });
      return;
    }
    const payload = buildFamilyPayload({
      ...familyForm,
      nama_kepala_keluarga: namaKepalaKeluarga,
      no_rumah: nomorRumah,
    });
    const { data: latestFamilies, error: familyCheckError } = await fetchFamilyDuplicateCandidates(client);
    if (familyCheckError) {
      setNotice({
        type: "error",
        text: "Tidak dapat memeriksa kemungkinan data ganda. Silakan coba lagi: " + familyCheckError.message,
      });
      return;
    }
    const possibleDuplicate = (latestFamilies || []).find(family =>
      family.id !== editingFamilyId && isLikelyDuplicateFamily(payload, family)
    );

    const save = async () => {
      const { error } = await saveFamilyRecord(client, payload, editingFamilyId);
      if (error) {
        setNotice({ type: "error", text: "Data keluarga gagal disimpan: " + error.message });
        return;
      }
      setNotice({
        type: "success",
        text: editingFamilyId ? "Data keluarga berhasil diperbarui." : "Data keluarga berhasil ditambahkan.",
      });
      setShowFamilyForm(false);
      setEditingFamilyId(null);
      setFamilyForm(emptyFamilyForm);
      await loadData();
    };

    if (possibleDuplicate) {
      requestConfirmation({
        title: "Periksa Kemungkinan Data Keluarga Ganda",
        message: "Nama kepala keluarga, blok, dan nomor rumah cocok dengan data yang sudah terdaftar.",
        details: [
          "Data terdaftar: " + possibleDuplicate.nama_kepala_keluarga + " · Blok " + (possibleDuplicate.blok || "—") + " · Rumah " + (possibleDuplicate.no_rumah || "—"),
          "Periksa apakah ini keluarga yang sama sebelum menyimpan.",
          "Jika memang keluarga berbeda yang tinggal di alamat tersebut, Anda dapat melanjutkan.",
        ],
        confirmLabel: "Tetap Simpan",
        tone: "warning",
        onConfirm: save,
      });
      return;
    }
    await save();
  }

  function resetFamilyForm() {
    if (role !== "super_admin" && role !== "sekretaris") return;
    setEditingFamilyId(null);
    setFamilyForm(emptyFamilyForm);
    setShowFamilyForm(true);
  }

  return { startEditFamily, deleteFamily, addFamily, resetFamilyForm };
}
