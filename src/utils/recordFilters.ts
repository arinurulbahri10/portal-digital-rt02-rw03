import type { Bill, Cash, Family, Payment, Period } from "../types";
import { getPaymentCategoryForBill } from "./paymentCategory";

export function filterCashTransactions(
  cash: Cash[],
  categories: { id: number; nama_kategori: string }[],
  search: string,
  typeFilter: string,
  categoryFilter: string,
) {
  const query = search.trim().toLowerCase();
  const categoryNameById = new Map(
    categories.map((category) => [category.id, category.nama_kategori]),
  );

  return cash.filter((item) => {
    const category = categoryNameById.get(item.kategori_id) || "";
    const matchesSearch =
      !query ||
      [category, item.keterangan, item.jenis_transaksi, item.metode_pembayaran]
        .join(" ")
        .toLowerCase()
        .includes(query);
    const matchesType = typeFilter === "semua" || item.jenis_transaksi === typeFilter;
    const matchesCategory =
      categoryFilter === "semua" || String(item.kategori_id) === categoryFilter;
    return matchesSearch && matchesType && matchesCategory;
  });
}

export function filterPayments(
  payments: Payment[],
  bills: Bill[],
  families: Family[],
  periods: Period[],
  types: any[],
  search: string,
  methodFilter: string,
  periodFilter: string,
  typeFilter: string,
) {
  const query = search.trim().toLowerCase();
  const billById = new Map(bills.map((bill) => [bill.id, bill]));
  const familyById = new Map(families.map((family) => [family.id_kk, family]));
  const periodById = new Map(periods.map((period) => [period.id, period]));

  return payments.filter((payment) => {
    const bill = billById.get(payment.tagihan_iuran_id);
    const family = bill ? familyById.get(bill.id_kk) : undefined;
    const period = periodById.get(bill?.periode_iuran_id ?? -1)?.nama_periode || "";
    const matchesSearch =
      !query ||
      [family?.nama_kepala_keluarga, family?.kode_kk, period, payment.nomor_bukti]
        .join(" ")
        .toLowerCase()
        .includes(query);
    const matchesMethod =
      methodFilter === "semua" || payment.metode_pembayaran === methodFilter;
    const matchesPeriod =
      periodFilter === "semua" || String(bill?.periode_iuran_id) === periodFilter;
    const matchesType =
      typeFilter === "semua" ||
      getPaymentCategoryForBill(bill, periods, types) === typeFilter;
    return matchesSearch && matchesMethod && matchesPeriod && matchesType;
  });
}

export function filterBills(
  bills: Bill[],
  families: Family[],
  periods: Period[],
  paidByBill: Record<number, number>,
  search: string,
  statusFilter: string,
) {
  const query = search.trim().toLowerCase();
  const familyById = new Map(families.map((family) => [family.id_kk, family]));
  const periodById = new Map(periods.map((period) => [period.id, period]));

  return bills.filter((bill) => {
    const paid = paidByBill[bill.id] || 0;
    const status =
      paid >= Number(bill.nominal_tagihan) ? "lunas" : paid > 0 ? "sebagian" : "belum";
    const family = familyById.get(bill.id_kk);
    const period = periodById.get(bill.periode_iuran_id)?.nama_periode || "Periode";
    const matchesSearch =
      !query ||
      [family?.nama_kepala_keluarga, family?.kode_kk, period]
        .join(" ")
        .toLowerCase()
        .includes(query);
    const matchesStatus = statusFilter === "semua" || status === statusFilter;
    return matchesSearch && matchesStatus;
  });
}
