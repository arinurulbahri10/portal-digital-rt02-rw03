import { supabase } from "../lib/supabase";

type SupabaseClient = NonNullable<typeof supabase>;

type CashCategoryInput = {
  kode_kategori: string;
  nama_kategori: string;
  jenis_transaksi: string;
  aktif: boolean;
};

type CashCategoryUpdate = Pick<CashCategoryInput, "kode_kategori" | "nama_kategori" | "jenis_transaksi">;

export function addCashCategory(client: SupabaseClient, input: CashCategoryInput) {
  return client.from("kategori_kas").insert(input);
}

export function setCashCategoryActive(client: SupabaseClient, id: number, active: boolean) {
  return client.from("kategori_kas").update({ aktif: active }).eq("id", id);
}

export function updateCashCategory(client: SupabaseClient, id: number, input: CashCategoryUpdate) {
  return client.from("kategori_kas").update(input).eq("id", id);
}

export function deleteCashCategory(client: SupabaseClient, id: number) {
  return client.from("kategori_kas").delete().eq("id", id);
}
