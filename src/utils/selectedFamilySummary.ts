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
  const selectedFamilyBills: Bill[] = [];
  const selectedFamilyBillIds = new Set<number>();
  let selectedFamilyBilled = 0;
  let selectedFamilyPaid = 0;

  for (const bill of bills) {
    if (bill.id_kk !== selectedFamilyId) continue;

    selectedFamilyBills.push(bill);
    selectedFamilyBillIds.add(bill.id);
    selectedFamilyBilled += Number(bill.nominal_tagihan);
    selectedFamilyPaid += paidByBill[bill.id] || 0;
  }

  selectedFamilyBills.sort((a, b) => b.id - a.id);

  const selectedFamilyPayments = payments
    .filter((payment) => selectedFamilyBillIds.has(payment.tagihan_iuran_id))
    .sort((a, b) => b.tanggal_bayar.localeCompare(a.tanggal_bayar));

  return {
    selectedFamily,
    selectedFamilyBills,
    selectedFamilyPayments,
    selectedFamilyBilled,
    selectedFamilyPaid,
    selectedFamilyRemaining: Math.max(0, selectedFamilyBilled - selectedFamilyPaid),
  };
}
