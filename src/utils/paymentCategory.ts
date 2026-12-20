import type { Bill, Period } from "../types";

type FeeType = { id: number; nama_iuran: string };

export function getPaymentCategoryForBill(
  bill: Bill | undefined,
  periods: Period[],
  types: FeeType[],
): "kas" | "kegiatan" {
  const name = types.find((type) =>
    type.id === periods.find((period) => period.id === bill?.periode_iuran_id)?.jenis_iuran_id
  )?.nama_iuran || "";

  return /kas rt|bulanan/i.test(name) ? "kas" : "kegiatan";
}
