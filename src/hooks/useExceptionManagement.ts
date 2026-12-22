import type { Dispatch, FormEvent, SetStateAction } from "react";
import type { Exception, Family, Notice, Role } from "../types";
import { supabase } from "../lib/supabase";
import { insertExceptionRecord, setExceptionActive } from "../services/exceptionService";

type ExceptionForm = {
  id_kk: string;
  jenis_perlakuan: string;
  nominal_khusus: string;
  alasan: string;
  berlaku_mulai: string;
  berlaku_sampai: string;
};

type Confirmation = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type UseExceptionManagementInput = {
  role: Role | null;
  exceptions: Exception[];
  families: Family[];
  exceptionForm: ExceptionForm;
  setExceptionForm: Dispatch<SetStateAction<ExceptionForm>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  requestConfirmation: (config: Confirmation) => void;
  loadData: () => Promise<void>;
};

export function useExceptionManagement({
  role,
  exceptions,
  families,
  exceptionForm,
  setExceptionForm,
  setNotice,
  requestConfirmation,
  loadData,
}: UseExceptionManagementInput) {
  async function saveException(event: FormEvent) {
    event.preventDefault();
    const client = supabase;
    if (!client || role !== "super_admin") return;

    if (!exceptionForm.id_kk || !exceptionForm.berlaku_mulai) {
      setNotice({ type: "error", text: "Kepala Keluarga dan tanggal mulai wajib diisi." });
      return;
    }
    if (
      exceptionForm.jenis_perlakuan === "nominal_khusus" &&
      (!Number.isFinite(Number(exceptionForm.nominal_khusus)) || Number(exceptionForm.nominal_khusus) < 0)
    ) {
      setNotice({ type: "error", text: "Nominal Khusus wajib diisi dengan angka 0 atau lebih." });
      return;
    }

    try {
      const { data: { user } } = await client.auth.getUser();
      if (!user) {
        setNotice({ type: "error", text: "Sesi pengguna tidak ditemukan. Silakan masuk kembali." });
        return;
      }

      const payload = {
        id_kk: Number(exceptionForm.id_kk),
        jenis_perlakuan: exceptionForm.jenis_perlakuan,
        nominal_khusus: exceptionForm.jenis_perlakuan === "nominal_khusus" ? Number(exceptionForm.nominal_khusus) : null,
        alasan: exceptionForm.alasan || null,
        berlaku_mulai: exceptionForm.berlaku_mulai,
        berlaku_sampai: exceptionForm.berlaku_sampai || null,
        aktif: true,
        created_by: user.id,
      };
      const { error } = await insertExceptionRecord(client, payload);
      if (error) {
        setNotice({ type: "error", text: error.message });
      } else {
        setNotice({ type: "success", text: "Pengecualian iuran berhasil disimpan." });
        setExceptionForm({ ...exceptionForm, id_kk: "", nominal_khusus: "", alasan: "" });
        await loadData();
      }
    } catch (error) {
      setNotice({
        type: "error",
        text: error instanceof Error
          ? "Gagal menyimpan pengecualian iuran: " + error.message
          : "Terjadi kesalahan saat menyimpan pengecualian iuran. Silakan coba lagi.",
      });
    }
  }

  async function toggleException(id: number, aktif: boolean) {
    const client = supabase;
    if (!client || role !== "super_admin") return;
    const exception = exceptions.find(item => item.id === id);
    const familyName = families.find(item => item.id_kk === exception?.id_kk)?.nama_kepala_keluarga || "keluarga ini";

    requestConfirmation({
      title: aktif ? "Nonaktifkan Pengecualian Iuran?" : "Aktifkan Pengecualian Iuran?",
      message: "Status pengecualian untuk " + familyName + (aktif ? " akan dinonaktifkan." : " akan diaktifkan kembali."),
      confirmLabel: aktif ? "Ya, Nonaktifkan" : "Ya, Aktifkan",
      tone: aktif ? "warning" : "primary",
      onConfirm: async () => {
        const { data: { user } } = await client.auth.getUser();
        if (!user) {
          setNotice({ type: "error", text: "Sesi pengguna tidak ditemukan. Silakan masuk kembali." });
          return;
        }
        const { error } = await setExceptionActive(client, id, !aktif, user.id);
        if (error) {
          setNotice({ type: "error", text: error.message });
        } else {
          setNotice({ type: "success", text: "Status pengecualian diperbarui." });
          await loadData();
        }
      },
    });
  }

  return { saveException, toggleException };
}
