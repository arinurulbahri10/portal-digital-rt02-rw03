import { supabase } from "../lib/supabase";

type SupabaseClient = NonNullable<typeof supabase>;

type DuesTypeInput = {
  nama_iuran: string;
  kode_iuran: string;
  kategori: string;
  frekuensi: string;
  kategori_kas_id: number;
  deskripsi: string | null;
};

export function saveDuesTypeRecord(client: SupabaseClient, input: DuesTypeInput, editingId: number | null) {
  return editingId
    ? client.from("jenis_iuran").update(input).eq("id", editingId)
    : client.from("jenis_iuran").insert({ ...input, aktif: true });
}

export function setDuesTypeActive(client: SupabaseClient, id: number, active: boolean) {
  return client.from("jenis_iuran").update({ aktif: active }).eq("id", id);
}

export function fetchDuesTypeUsage(client: SupabaseClient, id: number) {
  return client.from("periode_iuran").select("id").eq("jenis_iuran_id", id).limit(1);
}

export function deleteDuesTypeRecord(client: SupabaseClient, id: number) {
  return client.from("jenis_iuran").delete().eq("id", id);
}
