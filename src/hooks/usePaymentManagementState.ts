import { useState } from "react";
import type { Receipt } from "../types";

/**
 * Owns payment workflow filters, form state, batch selection and receipt UI state.
 * Payment validation and database operations remain in their existing layers.
 */
export function usePaymentManagementState() {
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("semua");
  const [paymentPeriodFilter, setPaymentPeriodFilter] = useState("semua");
  const [paymentTypeFilter, setPaymentTypeFilter] = useState("semua");
  const [paymentFamilyPickerOpen, setPaymentFamilyPickerOpen] = useState(false);
  const [paymentFamilySearch, setPaymentFamilySearch] = useState("");
  const [temporaryPaymentBillIds, setTemporaryPaymentBillIds] = useState<number[]>([]);
  const [paymentForm, setPaymentForm] = useState({
    billId: "",
    amount: "",
    method: "tunai",
    date: "2027-01-01",
    note: "",
  });
  const [selectedPaymentBillIds, setSelectedPaymentBillIds] = useState<number[]>([]);
  const [paymentAmounts, setPaymentAmounts] = useState<Record<number, string>>({});
  const [paymentConfirmOpen, setPaymentConfirmOpen] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  return {
    paymentSearch, setPaymentSearch,
    paymentMethodFilter, setPaymentMethodFilter,
    paymentPeriodFilter, setPaymentPeriodFilter,
    paymentTypeFilter, setPaymentTypeFilter,
    paymentFamilyPickerOpen, setPaymentFamilyPickerOpen,
    paymentFamilySearch, setPaymentFamilySearch,
    temporaryPaymentBillIds, setTemporaryPaymentBillIds,
    paymentForm, setPaymentForm,
    selectedPaymentBillIds, setSelectedPaymentBillIds,
    paymentAmounts, setPaymentAmounts,
    paymentConfirmOpen, setPaymentConfirmOpen,
    paymentSaving, setPaymentSaving,
    receipt, setReceipt,
    receiptOpen, setReceiptOpen,
  };
}
