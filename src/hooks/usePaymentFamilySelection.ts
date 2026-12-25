import type { Dispatch, SetStateAction } from "react";
import type { Bill } from "../types";

interface PaymentFormState {
  billId: string;
  amount: string;
  method: string;
  date: string;
  note: string;
}

interface UsePaymentFamilySelectionParams {
  availableBills: Bill[];
  selectedBillIds: number[];
  setSelectedBillIds: Dispatch<SetStateAction<number[]>>;
  setPaymentAmounts: Dispatch<SetStateAction<Record<number, string>>>;
  setPaymentForm: Dispatch<SetStateAction<PaymentFormState>>;
  setReceipt: (receipt: null) => void;
  setReceiptOpen: (open: boolean) => void;
  paidByBill: Record<number, number>;
}

/**
 * Selects or clears every outstanding bill belonging to exactly one household.
 * State setters are deliberately called independently (not from inside another
 * state updater) so React Strict Mode cannot replay nested side effects.
 */
export function usePaymentFamilySelection({
  availableBills,
  selectedBillIds,
  setSelectedBillIds,
  setPaymentAmounts,
  setPaymentForm,
  setReceipt,
  setReceiptOpen,
  paidByBill,
}: UsePaymentFamilySelectionParams) {
  return (bill: Bill) => {
    const householdBills = availableBills.filter(
      item => item.id_kk === bill.id_kk &&
        Number(item.nominal_tagihan) > (paidByBill[item.id] || 0),
    );
    const householdBillIds = [...new Set(householdBills.map(item => item.id))];
    if (householdBillIds.length === 0) return;

    const isOnlyThisHouseholdSelected =
      selectedBillIds.length === householdBillIds.length &&
      householdBillIds.every(id => selectedBillIds.includes(id));
    const nextIds = isOnlyThisHouseholdSelected ? [] : householdBillIds;

    setSelectedBillIds(nextIds);
    setPaymentAmounts(currentAmounts => {
      const updated = { ...currentAmounts };
      selectedBillIds.forEach(id => { delete updated[id]; });
      householdBillIds.forEach(id => { delete updated[id]; });
      if (nextIds.length > 0) {
        householdBills.forEach(item => {
          const remaining = Math.max(
            0,
            Number(item.nominal_tagihan) - (paidByBill[item.id] || 0),
          );
          updated[item.id] = String(remaining);
        });
      }
      return updated;
    });
    setPaymentForm(form => ({
      ...form,
      billId: String(nextIds[0] || ""),
      amount: "",
    }));
    setReceipt(null);
    setReceiptOpen(false);
  };
}
