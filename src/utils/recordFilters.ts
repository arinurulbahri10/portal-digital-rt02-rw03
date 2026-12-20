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
  return cash.filter((item) => {
    const category =
      categories.find((candidate) => candidate.id === item.kategori_id)?.nama_kategori || "";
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
  return payments.filter((payment) => {
    const bill = bills.find((item) => item.id === payment.tagihan_iuran_id);
    const family = families.find((item) => item.id_kk === bill?.id_kk);
    const period = periods.find((item) => item.id === bill?.periode_iuran_id)?.nama_periode || "";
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
  return bills.filter((bill) => {
    const paid = paidByBill[bill.id] || 0;
    const status =
      paid >= Number(bill.nominal_tagihan) ? "lunas" : paid > 0 ? "sebagian" : "belum";
    const family = families.find((item) => item.id_kk === bill.id_kk);
    const period =
      periods.find((item) => item.id === bill.periode_iuran_id)?.nama_periode || "Periode";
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
