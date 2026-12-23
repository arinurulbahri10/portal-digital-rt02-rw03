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
    const rect = node.getBoundingClientRect();
    const captureWidth = Math.ceil(rect.width);
    const captureHeight = Math.ceil(node.scrollHeight);
    if (!captureWidth || !captureHeight) return null;

    return await toBlob(node, {
      backgroundColor: "#ffffff",
      cacheBust: true,
      // Lock the SVG and cloned root to the card's real rendered dimensions.
      // This prevents a wider export canvas from creating a blank strip beside the card.
      width: captureWidth,
      height: captureHeight,
      pixelRatio: 3,
      style: {
        width: `${captureWidth}px`,
        minWidth: `${captureWidth}px`,
        maxWidth: `${captureWidth}px`,
        height: `${captureHeight}px`,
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
