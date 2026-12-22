import type { Dispatch, SetStateAction } from "react";
import type { Bill } from "../types";

interface PaymentFormState {
  billId: string;
  amount: string;
  [key: string]: unknown;
}

interface UsePaymentFamilySelectionParams {
  selectedBillIds: number[];
  setSelectedBillIds: Dispatch<SetStateAction<number[]>>;
  setPaymentAmounts: Dispatch<SetStateAction<Record<number, string>>>;
  setPaymentForm: Dispatch<SetStateAction<PaymentFormState>>;
  setReceipt: (receipt: null) => void;
  setReceiptOpen: (open: boolean) => void;
  paidByBill: Record<number, number>;
}

/**
 * Updates the selected bills and related payment-entry state from the family picker.
 */
export function usePaymentFamilySelection({
  selectedBillIds,
  setSelectedBillIds,
  setPaymentAmounts,
  setPaymentForm,
  setReceipt,
  setReceiptOpen,
  paidByBill,
}: UsePaymentFamilySelectionParams) {
  return (bill: Bill) => {
    const paid = paidByBill[bill.id] || 0;
    const remaining = Math.max(0, Number(bill.nominal_tagihan) - paid);

    setSelectedBillIds((current) => {
      const next = current.includes(bill.id)
        ? current.filter((id) => id !== bill.id)
        : [...current, bill.id];

      setPaymentAmounts((currentAmounts) => {
        const updated = { ...currentAmounts };
        if (next.includes(bill.id) && updated[bill.id] === undefined) {
          updated[bill.id] = String(remaining);
        }
        if (!next.includes(bill.id)) delete updated[bill.id];
        return updated;
      });

      setPaymentForm((form) => ({ ...form, billId: String(next[0] || ""), amount: "" }));
      return next;
    });

    setReceipt(null);
    setReceiptOpen(false);
  };
}
