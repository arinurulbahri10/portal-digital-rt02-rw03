import type { Dispatch, SetStateAction } from "react";
import { supabase } from "../lib/supabase";
import type { Notice, Period, Role } from "../types";
import { money } from "../utils/format";
import { closePeriodRecord, issuePeriodRecord } from "../services/periodService";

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
  periods: Period[];
  periodRecipients: Record<number, number[]>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  requestConfirmation: (config: ConfirmationConfig) => void;
  loadData: () => Promise<void>;
};

export function usePeriodActions({
  role,
  periods,
  periodRecipients,
  setNotice,
  requestConfirmation,
  loadData,
}: Props) {
  function closePeriod(id: number) {
    if (!supabase || (role !== "super_admin" && role !== "bendahara")) return;
    const db = supabase;
    const period = periods.find((item) => item.id === id);
    requestConfirmation({
      title: "Tutup Periode Iuran?",
      message: "Periode " + (period?.nama_periode || "ini") + " akan ditutup. Setelah ditutup, periode tidak dapat diproses kembali.",
      details: [
        "Pastikan seluruh data tagihan sudah benar.",
        "Pembayaran yang masih diperbolehkan mengikuti aturan sistem.",
      ],
      confirmLabel: "Ya, Tutup Periode",
      tone: "warning",
      onConfirm: async () => {
        const { error } = await closePeriodRecord(db, id);
        if (error) setNotice({ type: "error", text: error.message });
        else {
          setNotice({ type: "success", text: "Periode berhasil ditutup." });
          loadData();
        }
      },
    });
  }

  function issuePeriod(id: number) {
    if (!supabase || (role !== "super_admin" && role !== "bendahara")) return;
    const db = supabase;
    const period = periods.find((item) => item.id === id);
    const recipients = periodRecipients[id] || [];
    requestConfirmation({
      title: "Terbitkan Periode Iuran?",
      message: "Periode " + (period?.nama_periode || "ini") + " akan diterbitkan menjadi tagihan.",
      details: [
        "Nominal: " + money(Number(period?.nominal || 0)),
        "Penerima terpilih: " + recipients.length + " KK",
        "Daftar penerima dan nominal akan dikunci setelah diterbitkan.",
      ],
      confirmLabel: "Ya, Terbitkan",
      tone: "primary",
      onConfirm: async () => {
        const { error } = await issuePeriodRecord(db, id);
        if (error) setNotice({ type: "error", text: error.message });
        else {
          setNotice({ type: "success", text: "Tagihan berhasil diterbitkan." });
          loadData();
        }
      },
    });
  }

  return { closePeriod, issuePeriod };
}
