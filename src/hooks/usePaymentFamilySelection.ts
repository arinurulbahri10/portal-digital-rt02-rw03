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
  setSelectedBillIds: Dispatch<SetStateAction<number[]>>;
  setPaymentAmounts: Dispatch<SetStateAction<Record<number, string>>>;
  setPaymentForm: Dispatch<SetStateAction<PaymentFormState>>;
  setReceipt: (receipt: null) => void;
  setReceiptOpen: (open: boolean) => void;
  paidByBill: Record<number, number>;
}

/**
 * Selecting a household selects all of its outstanding bills, including bills
 * created under different billing-period IDs. A payment batch remains one KK.
 */
export function usePaymentFamilySelection({
  availableBills,
  setSelectedBillIds,
  setPaymentAmounts,
  setPaymentForm,
  setReceipt,
  setReceiptOpen,
  paidByBill,
}: UsePaymentFamilySelectionParams) {
  return (bill: Bill) => {
    const householdBills = availableBills.filter(item => item.id_kk === bill.id_kk);
    const householdBillIds = householdBills.map(item => item.id);
    setSelectedBillIds(current => {
      const isSameHouseholdSelected = current.length > 0 &&
        current.every(id => householdBillIds.includes(id));
      const next = isSameHouseholdSelected ? [] : householdBillIds;
      setPaymentAmounts(currentAmounts => {
        const updated = { ...currentAmounts };
        householdBills.forEach(item => {
          if (!next.includes(item.id)) {
            delete updated[item.id];
            return;
          }
          const remaining = Math.max(0, Number(item.nominal_tagihan) - (paidByBill[item.id] || 0));
          updated[item.id] = String(remaining);
        });
        return updated;
      });
      setPaymentForm(form => ({
        ...form,
        billId: String(next[0] || ""),
        amount: "",
      }));
      return next;
    });
    setReceipt(null);
    setReceiptOpen(false);
  };
}
