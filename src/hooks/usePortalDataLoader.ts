import type { Dispatch, SetStateAction } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Role, Family, Period, Bill, Cash, Category, Payment, Exception, Notice } from "../types";
import { assignFamilyDisplayCodes } from "../utils/family";
import { mapBatchPaymentDetails } from "../utils/batchPaymentMapper";
import { fetchPortalData } from "../services/portalDataService";


interface UsePortalDataLoaderOptions {
  supabase: SupabaseClient | null;
  setRole: Dispatch<SetStateAction<Role | null>>;
  setDatabaseConnected: Dispatch<SetStateAction<boolean>>;
  setInitialDataReady: Dispatch<SetStateAction<boolean>>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  setOpeningBalanceRecorded: Dispatch<SetStateAction<boolean>>;
  setExceptions: Dispatch<SetStateAction<Exception[]>>;
  setFamilies: Dispatch<SetStateAction<Family[]>>;
  setPeriods: Dispatch<SetStateAction<Period[]>>;
  setBills: Dispatch<SetStateAction<Bill[]>>;
  setCash: Dispatch<SetStateAction<Cash[]>>;
  setCategories: Dispatch<SetStateAction<Category[]>>;
  setPayments: Dispatch<SetStateAction<Payment[]>>;
  setTypes: Dispatch<SetStateAction<any[]>>;
  setSettings: Dispatch<SetStateAction<any>>;
  setSettingsForm: Dispatch<SetStateAction<any>>;
  setOfficers: Dispatch<SetStateAction<any[]>>;
  setOfficerForm: Dispatch<SetStateAction<any>>;
  setPeriodRecipients: Dispatch<SetStateAction<Record<number, number[]>>>;
  setSignedIn: Dispatch<SetStateAction<boolean>>;
  setPassword: Dispatch<SetStateAction<string>>;
  setAccountMenuOpen: Dispatch<SetStateAction<boolean>>;
}

export function usePortalDataLoader(options: UsePortalDataLoaderOptions) {
  const {
    supabase, setRole, setDatabaseConnected, setInitialDataReady, setLoading,
    setNotice, setOpeningBalanceRecorded, setExceptions, setFamilies, setPeriods, setBills, setCash,
    setCategories, setPayments, setTypes, setSettings, setSettingsForm,
    setOfficers, setOfficerForm, setPeriodRecipients, setSignedIn, setPassword,
    setAccountMenuOpen,
  } = options;

  async function loadData() {
    if (!supabase) {
      setDatabaseConnected(false);
      setInitialDataReady(true);
      return;
    }

    setLoading(true);
    setDatabaseConnected(false);
    try {
      const { data: roleData, error: roleError } = await supabase.rpc("get_my_role");
      if (!roleError && roleData) {
        setRole(roleData as Role);
        // The cash ledger is already loaded for Super Admin through fetchPortalData.
        // Determine the one-time state from that existing read instead of calling a
        // not-yet-deployed RPC, which would incorrectly hide the category in Preview.
        setOpeningBalanceRecorded(roleData === "super_admin");
      } else {
        setDatabaseConnected(false);
        setNotice({ type: "error", text: "Akun ini belum memiliki peran pengurus yang aktif. Silakan hubungi Super Admin." });
        await supabase.auth.signOut({ scope: "local" });
        setSignedIn(false);
        setRole(null);
        setPassword("");
        setAccountMenuOpen(false);
        return;
      }

      const data = await fetchPortalData(supabase, roleData as Role);
      const {
        families: familyResult,
        periods: periodResult,
        bills: billResult,
        cash: cashResult,
        categories: categoryResult,
        payments: paymentResult,
        batchDetails,
        batches,
        types: typeResult,
        settings: settingsResult,
        officers: officerResult,
        recipients,
      } = data;

      const firstError = data.firstError;
      if (roleData === "super_admin") {
        // Fail closed if the ledger query cannot be verified; otherwise include
        // every saldo_awal row, including cancelled rows, in the one-time check.
        setOpeningBalanceRecorded(
          cashResult.error
            ? true
            : (cashResult.data || []).some((item: { jenis_transaksi: string }) => item.jenis_transaksi === "saldo_awal"),
        );
      } else {
        setOpeningBalanceRecorded(false);
      }
      setDatabaseConnected(!firstError);
      if (data.exceptions?.data) setExceptions(data.exceptions.data as Exception[]);
      else if (roleData !== "super_admin") setExceptions([]);
      if (data.exceptions?.error && !firstError) {
        setNotice({ type: "error", text: data.exceptions.error.message });
      }
      if (firstError) setNotice({ type: "error", text: firstError.message });

      if (familyResult.data) setFamilies(assignFamilyDisplayCodes(familyResult.data as Family[]));
      if (periodResult.data) setPeriods(periodResult.data as Period[]);
      if (billResult.data) setBills(billResult.data as Bill[]);
      if (cashResult.data) setCash(cashResult.data as Cash[]);
      if (categoryResult.data) setCategories(categoryResult.data as Category[]);
      if (paymentResult.data) {
        const direct = paymentResult.data as Payment[];
        const batchRows = mapBatchPaymentDetails(
          (batchDetails.data || []) as { id: number; pembayaran_batch_id: number; tagihan_iuran_id: number; nominal_bayar: number }[],
          (batches.data || []) as { id: number; tanggal_bayar: string; metode_pembayaran: string; status_pembayaran: string; nomor_kwitansi: string | null }[],
        );
        setPayments([...direct, ...batchRows]);
      }
      if (typeResult.data) setTypes(typeResult.data as any[]);
      if (settingsResult.data) {
        setSettings(settingsResult.data);
        setSettingsForm({
          nomor_rt: settingsResult.data.nomor_rt || "02",
          nomor_rw: settingsResult.data.nomor_rw || "03",
          nama_kelurahan: settingsResult.data.nama_kelurahan || "Pabuaran",
          nama_kecamatan: settingsResult.data.nama_kecamatan || "Cibinong",
          nama_kabupaten_kota: settingsResult.data.nama_kabupaten_kota || "Bogor",
          nama_provinsi: settingsResult.data.nama_provinsi || "Jawa Barat",
          alamat_sekretariat: settingsResult.data.alamat_sekretariat || "",
        });
      }
      if (officerResult.data) {
        setOfficers(officerResult.data);
        setOfficerForm({
          ketua: officerResult.data.find((item: any) => item.jabatan === "Ketua RT")?.nama_petugas || "",
          bendahara: officerResult.data.find((item: any) => item.jabatan === "Bendahara")?.nama_petugas || "",
          sekretaris: officerResult.data.find((item: any) => item.jabatan === "Sekretaris")?.nama_petugas || "",
        });
      }
      if (recipients.data) {
        const grouped: Record<number, number[]> = {};
        (recipients.data as { periode_iuran_id: number; id_kk: number }[]).forEach((item) => {
          (grouped[item.periode_iuran_id] ||= []).push(item.id_kk);
        });
        setPeriodRecipients(grouped);
      }
    } catch (error) {
      setDatabaseConnected(false);
      setNotice({
        type: "error",
        text: error instanceof Error
          ? "Gagal memuat data: " + error.message
          : "Gagal memuat data portal. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setLoading(false);
      setInitialDataReady(true);
    }
  }

  return { loadData };
}
