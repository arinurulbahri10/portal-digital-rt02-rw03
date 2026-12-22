import { supabase } from "../lib/supabase";

type SupabaseClient = NonNullable<typeof supabase>;

type CashTransactionInput = {
  categoryId: number;
  transactionType: string;
  amount: number;
  date: string;
  method: string;
  note: string | null;
};

export function recordCashTransaction(client: SupabaseClient, input: CashTransactionInput) {
  return client.rpc("catat_transaksi_kas", {
    p_kategori_id: input.categoryId,
    p_jenis_transaksi: input.transactionType,
    p_nominal: input.amount,
    p_tanggal: input.date,
    p_metode_pembayaran: input.method,
    p_keterangan: input.note,
  });
}
