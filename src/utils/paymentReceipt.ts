import type { Payment } from "../types";

/**
 * Determines whether a payment belongs to the cumulative amount represented
 * by a receipt row. Batch rows use the batch header ID, never the synthetic
 * negative detail ID assigned by the UI mapper.
 */
export function isPaymentAtOrBeforeReceiptRow(item: Payment, row: Payment): boolean {
  if (item.tagihan_iuran_id !== row.tagihan_iuran_id) return false;
  if (String(item.status_pembayaran || "").toLowerCase() !== "tercatat") return false;
  if (item.tanggal_bayar < row.tanggal_bayar) return true;
  if (item.tanggal_bayar > row.tanggal_bayar) return false;

  if (row.batch_id != null && item.batch_id != null) {
    return item.batch_id <= row.batch_id;
  }

  // Legacy standalone/mixed records have no shared sequence identifier.
  return item.id <= row.id;
}
