import type { Receipt } from "../types";
import { dateID, money } from "./format";

/**
 * Captures the same receipt card rendered in the payment receipt modal.
 * html-to-image is loaded only after the user requests a PNG export/share.
 */
export async function buildReceiptBlob(_receipt: Receipt): Promise<Blob | null> {
  const node = document.getElementById("payment-receipt-card");
  if (!node) return null;

  try {
    // Wait for web fonts before capture so the PNG uses the same crisp typography as the preview.
    if (document.fonts?.ready) await document.fonts.ready;
    const { toBlob } = await import("html-to-image");
    return await toBlob(node, {
      backgroundColor: "#ffffff",
      cacheBust: true,
      // Render at a fixed wide canvas so mobile viewport constraints cannot
      // squeeze the item columns or wrap currency values in the shared image.
      pixelRatio: 2.5,
      width: 600,
      style: {
        width: "600px",
        minWidth: "600px",
        maxWidth: "600px",
        boxSizing: "border-box",
        margin: "0",
        boxShadow: "none",
        transform: "none",
      },
    });
  } catch (error) {
    console.error("Gagal mengekspor kartu kwitansi:", error);
    return null;
  }
}

export function buildReceiptShareMessage(receipt: Receipt): string {
  const items = receipt.items?.length
    ? receipt.items
    : [{
        name: receipt.period,
        amount: receipt.amount,
        billTotal: receipt.billTotal,
        remaining: receipt.remaining,
        status: receipt.billStatus,
      }];
  const itemLines = items.map((item, index) =>
    (index + 1) + ". " + item.name +
    " | Tagihan: " + money(item.billTotal) +
    " | Dibayar: " + money(item.amount) +
    " | Sisa: " + money(item.remaining) +
    " | " + item.status
  );

  return [
    "BUKTI PEMBAYARAN IURAN RT 02 RW 03",
    "Nomor: " + receipt.number,
    "Tanggal: " + dateID(receipt.date),
    "Kepala Keluarga: " + receipt.family,
    "Kode KK: " + receipt.code,
    "Metode: " + receipt.method.toUpperCase(),
    "Status pencatatan: " + receipt.status,
    "Status tagihan: " + receipt.billStatus,
    "Rincian pembayaran:",
    ...itemLines,
    "Total kewajiban: " + money(receipt.billTotal),
    "Total dibayarkan: " + money(receipt.amount),
    "Sisa tagihan: " + money(receipt.remaining),
    "Terima kasih.",
  ].join("\n");
}
