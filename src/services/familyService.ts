import { supabase } from "../lib/supabase";

type SupabaseClient = NonNullable<typeof supabase>;

export function fetchFamilyDuplicateCandidates(client: SupabaseClient) {
  return client.from("keluarga").select("id,nama_kepala_keluarga,blok,no_rumah");
}

export function saveFamilyRecord(
  client: SupabaseClient,
  payload: Record<string, unknown>,
  editingFamilyId: string | null
) {
  return editingFamilyId
    ? client.from("keluarga").update(payload).eq("id", editingFamilyId)
    : client.from("keluarga").insert(payload);
}

export function deleteFamilyRecord(client: SupabaseClient, id: string) {
  return client.rpc("hapus_keluarga", { p_id: id });
}

export function fetchImportFamilyCandidates(client: SupabaseClient) {
  return client.from("keluarga").select("nama_kepala_keluarga,blok,no_rumah");
}

export function insertFamilyRecords(
  client: SupabaseClient,
  rows: Record<string, unknown>[]
) {
  return client.from("keluarga").insert(rows);
}
