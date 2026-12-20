import { supabase } from "../lib/supabase";

type SupabaseClient = NonNullable<typeof supabase>;

type ExceptionRecordInput = {
  id_kk: number;
  jenis_perlakuan: string;
  nominal_khusus: number | null;
  alasan: string | null;
  berlaku_mulai: string;
  berlaku_sampai: string | null;
  aktif: boolean;
  created_by: string;
};

export function insertExceptionRecord(client: SupabaseClient, input: ExceptionRecordInput) {
  return client.from("pengecualian_iuran_kk").insert(input);
}

export function setExceptionActive(client: SupabaseClient, id: number, active: boolean, updatedBy: string) {
  return client.from("pengecualian_iuran_kk").update({ aktif: active, updated_by: updatedBy }).eq("id", id);
}
