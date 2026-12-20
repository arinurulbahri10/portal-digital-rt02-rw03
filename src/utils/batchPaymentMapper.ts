import type { Payment } from "../types";

type BatchDetail = {
  id: number;
  pembayaran_batch_id: number;
  tagihan_iuran_id: number;
  nominal_bayar: number;
};

type PaymentBatch = {
  id: number;
  tanggal_bayar: string;
  metode_pembayaran: string;
  status_pembayaran: string;
  nomor_kwitansi: string | null;
};

/** Convert batch payment details into the common payment shape used by the portal. */
export function mapBatchPaymentDetails(
  details: BatchDetail[],
  batches: PaymentBatch[]
): Payment[] {
  const batchesById = new Map(batches.map(batch => [batch.id, batch]));

  return details.flatMap(detail => {
    const batch = batchesById.get(detail.pembayaran_batch_id);
    if (!batch) return [];

    return [{
      id: -Number(detail.id),
      batch_id: Number(batch.id),
      tagihan_iuran_id: detail.tagihan_iuran_id,
      tanggal_bayar: batch.tanggal_bayar,
      nominal_bayar: detail.nominal_bayar,
      metode_pembayaran: batch.metode_pembayaran,
      status_pembayaran: batch.status_pembayaran,
      nomor_bukti: batch.nomor_kwitansi,
      catatan: null
    }];
  });
}
