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
  _types: any[],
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
    const periodRecord = periodById.get(bill?.periode_iuran_id ?? -1);
    const period = periodRecord?.nama_periode || "";
    const matchesSearch =
      !query ||
      [family?.nama_kepala_keluarga, family?.kode_kk, period, periodRecord?.kode_periode, payment.nomor_bukti]
        .join(" ")
        .toLowerCase()
        .includes(query);
    const matchesMethod =
      methodFilter === "semua" || payment.metode_pembayaran === methodFilter;
    const matchesPeriod =
      periodFilter === "semua" ||
      (periodRecord?.tanggal_mulai || "") + "|" + (periodRecord?.tanggal_akhir || "") === periodFilter;
    const matchesType =
      typeFilter === "semua" || String(bill?.periode_iuran_id) === typeFilter;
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
  today: string,
) {
  const query = search.trim().toLowerCase();
  const familyById = new Map(families.map((family) => [family.id_kk, family]));
  const periodById = new Map(periods.map((period) => [period.id, period]));

  const totalsByFamily = new Map<number, { total: number; paid: number; overdue: boolean }>();
  for (const bill of bills) {
    const current = totalsByFamily.get(bill.id_kk) || { total: 0, paid: 0, overdue: false };
    const amountPaid = Number(paidByBill[bill.id] || 0);
    current.total += Number(bill.nominal_tagihan || 0);
    current.paid += amountPaid;
    current.overdue = current.overdue || (
      Math.max(0, Number(bill.nominal_tagihan || 0) - amountPaid) > 0 &&
      Boolean(bill.tanggal_jatuh_tempo) &&
      bill.tanggal_jatuh_tempo! < today
    );
    totalsByFamily.set(bill.id_kk, current);
  }

  const matchingHouseholds = new Set<number>();
  for (const [id_kk, totals] of totalsByFamily) {
    const householdBills = bills.filter((bill) => bill.id_kk === id_kk);
    const matchesSearch = !query || householdBills.some((bill) => {
      const family = familyById.get(id_kk);
      const period = periodById.get(bill.periode_iuran_id)?.nama_periode || "Periode";
      return [family?.nama_kepala_keluarga, family?.kode_kk, period]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
    const remaining = Math.max(0, totals.total - totals.paid);
    const status = remaining === 0 ? "lunas" : totals.overdue ? "terlambat" : totals.paid > 0 ? "sebagian" : "belum";
    const matchesStatus = statusFilter === "semua" || status === statusFilter;
    if (matchesSearch && matchesStatus) matchingHouseholds.add(id_kk);
  }

  // Keep every bill for a matched household so displayed totals and item details
  // remain complete even when the search term matches only one dues type.
  return bills.filter((bill) => matchingHouseholds.has(bill.id_kk));
}
