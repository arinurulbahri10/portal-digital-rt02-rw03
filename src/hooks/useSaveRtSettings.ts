import type { FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Notice } from "../types";
import { saveRtSettingsAndOfficers } from "../services/settingsService";

interface UseSaveRtSettingsOptions {
  supabase: SupabaseClient | null;
  role: string | null;
  settingsForm: Record<string, unknown>;
  officerForm: { ketua?: string; bendahara?: string; sekretaris?: string };
  setNotice: (notice: Notice | null) => void;
  requestConfirmation: (config: {
    title: string;
    message: string;
    details?: string[];
    confirmLabel: string;
    tone?: "danger" | "warning" | "primary";
    onConfirm: () => void | Promise<void>;
  }) => void;
  loadData: () => Promise<void>;
}

export function useSaveRtSettings(options: UseSaveRtSettingsOptions) {
  const {
    supabase, role, settingsForm, officerForm, setNotice,
    requestConfirmation, loadData,
  } = options;

  async function saveSettings(event: FormEvent) {
    event.preventDefault();
    if (!supabase || role !== "super_admin") return;

    const officers = [
      { jabatan: "Ketua RT", nama: officerForm.ketua || "" },
      { jabatan: "Bendahara", nama: officerForm.bendahara || "" },
      { jabatan: "Sekretaris", nama: officerForm.sekretaris || "" },
    ];
    const db = supabase;
    const settings = { ...settingsForm };

    requestConfirmation({
      title: "Simpan Pengaturan RT?",
      message: "Identitas RT dan susunan pengurus akan diperbarui sesuai data yang ditampilkan.",
      details: [
        "Periksa kembali nama dan informasi pengurus.",
        "Perubahan akan tersimpan sebagai pengaturan portal.",
      ],
      confirmLabel: "Ya, Simpan Pengaturan",
      tone: "primary",
      onConfirm: async () => {
        const { error } = await saveRtSettingsAndOfficers(db, settings, officers);
        if (error) {
          setNotice({ type: "error", text: error.message });
        } else {
          setNotice({ type: "success", text: "Identitas RT dan susunan pengurus berhasil diperbarui." });
          await loadData();
        }
      },
    });
  }

  return { saveSettings };
}
