import { supabase } from "../lib/supabase";

type SupabaseClient = NonNullable<typeof supabase>;

type BatchPaymentInput = {
  items: { tagihan_iuran_id: number; nominal_bayar: number }[];
  method: string;
  note: string | null;
  date: string;
};

type CancelPaymentInput = {
  paymentId: number;
  batchId?: number;
  reason: string;
};

export function recordBatchPayment(client: SupabaseClient, input: BatchPaymentInput) {
  return client.rpc("catat_pembayaran_iuran_batch", {
    p_items: input.items,
    p_metode_pembayaran: input.method,
    p_catatan: input.note,
    p_tanggal_bayar: input.date,
  });
}

export function fetchPaymentBatchReceipt(client: SupabaseClient, batchId: number | string) {
  return client
    .from("pembayaran_iuran_batch")
    .select("nomor_kwitansi,tanggal_bayar,total_nominal")
    .eq("id", batchId)
    .single();
}

export function cancelPaymentRecord(client: SupabaseClient, input: CancelPaymentInput) {
  return input.batchId
    ? client.rpc("batalkan_pembayaran_iuran_batch", {
        p_batch_id: input.batchId,
        p_alasan: input.reason,
      })
    : client.rpc("batalkan_pembayaran_iuran", {
        p_pembayaran_id: input.paymentId,
        p_alasan: input.reason,
      });
}
