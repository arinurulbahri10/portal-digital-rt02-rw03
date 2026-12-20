import type { Bill, Family, Payment } from "../types";

type SelectedFamilySummaryInput = {
  families: Family[];
  bills: Bill[];
  payments: Payment[];
  paidByBill: Record<number, number>;
  selectedFamilyId: number | null;
};

export function calculateSelectedFamilySummary({
  families,
  bills,
  payments,
  paidByBill,
  selectedFamilyId,
}: SelectedFamilySummaryInput) {
  const selectedFamily = families.find((family) => family.id_kk === selectedFamilyId) || null;
  const selectedFamilyBills = bills
    .filter((bill) => bill.id_kk === selectedFamilyId)
    .sort((a, b) => b.id - a.id);
  const selectedFamilyBillIds = new Set(selectedFamilyBills.map((bill) => bill.id));
  const selectedFamilyPayments = payments
    .filter((payment) => selectedFamilyBillIds.has(payment.tagihan_iuran_id))
    .sort((a, b) => b.tanggal_bayar.localeCompare(a.tanggal_bayar));
  const selectedFamilyBilled = selectedFamilyBills.reduce(
    (total, bill) => total + Number(bill.nominal_tagihan),
    0
  );
  const selectedFamilyPaid = selectedFamilyBills.reduce(
    (total, bill) => total + (paidByBill[bill.id] || 0),
    0
  );

  return {
    selectedFamily,
    selectedFamilyBills,
    selectedFamilyPayments,
    selectedFamilyBilled,
    selectedFamilyPaid,
    selectedFamilyRemaining: Math.max(0, selectedFamilyBilled - selectedFamilyPaid),
  };
}
