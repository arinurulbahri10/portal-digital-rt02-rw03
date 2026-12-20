import { supabase } from "../lib/supabase";

type SupabaseClient = NonNullable<typeof supabase>;

type PeriodRecordInput = {
  jenis_iuran_id: number;
  kode_periode: string;
  nama_periode: string;
  nominal: number;
  tanggal_mulai: string;
  tanggal_akhir: string;
  tanggal_jatuh_tempo: string | null;
  target_penerima: string;
};

export function fetchExistingPeriodCodes(client: SupabaseClient, codes: string[]) {
  return client
    .from("periode_iuran")
    .select("jenis_iuran_id,kode_periode")
    .in("kode_periode", codes);
}

export function insertPeriodRecord(client: SupabaseClient, input: PeriodRecordInput) {
  return client.from("periode_iuran").insert(input).select("id").single();
}

export function insertPeriodRecipients(client: SupabaseClient, periodId: number, recipientIds: number[]) {
  return client
    .from("periode_iuran_penerima")
    .insert(recipientIds.map((id_kk) => ({ periode_iuran_id: periodId, id_kk })));
}

export function deletePeriodRecipients(client: SupabaseClient, periodIds: number[]) {
  return client.from("periode_iuran_penerima").delete().in("periode_iuran_id", periodIds);
}

export function deletePeriodRecords(client: SupabaseClient, periodIds: number[]) {
  return client.from("periode_iuran").delete().in("id", periodIds);
}

export function closePeriodRecord(client: SupabaseClient, periodId: number) {
  return client.rpc("tutup_periode_iuran", { p_periode_iuran_id: periodId });
}

export function issuePeriodRecord(client: SupabaseClient, periodId: number) {
  return client.rpc("buat_tagihan_iuran", { p_periode_iuran_id: periodId });
}
