import type { Bill, Payment } from "../types";
import { getBillRemaining } from "./billStatus";

export type BillingOverview = {
  overdueBills: Bill[];
  billSummary: {
    total: number;
    paid: number;
    partial: number;
    unpaid: number;
    remaining: number;
    overdueAmount: number;
    overdueCount: number;
  };
  openPaymentBills: Bill[];
  paymentStats: {
    count: number;
    income: number;
    paid: number;
  };
};

export function calculateBillingOverview(
  selectedPeriodBills: Bill[],
  bills: Bill[],
  payments: Payment[],
  paidByBill: Record<number, number>,
  today: string,
): BillingOverview {
  const remainingForBill = (bill: Bill) => getBillRemaining(bill, paidByBill[bill.id] || 0);
  const overdueBills = selectedPeriodBills.filter(
    bill => remainingForBill(bill) > 0
      && Boolean(bill.tanggal_jatuh_tempo)
      && bill.tanggal_jatuh_tempo! < today,
  );

  return {
    overdueBills,
    billSummary: {
      total: selectedPeriodBills.length,
      paid: selectedPeriodBills.filter(bill => remainingForBill(bill) === 0).length,
      partial: selectedPeriodBills.filter(
        bill => (paidByBill[bill.id] || 0) > 0 && remainingForBill(bill) > 0,
      ).length,
      unpaid: selectedPeriodBills.filter(bill => (paidByBill[bill.id] || 0) <= 0).length,
      remaining: selectedPeriodBills.reduce((total, bill) => total + remainingForBill(bill), 0),
      overdueAmount: overdueBills.reduce((total, bill) => total + remainingForBill(bill), 0),
      overdueCount: overdueBills.length,
    },
    openPaymentBills: bills.filter(
      bill => Number(bill.nominal_tagihan) > (paidByBill[bill.id] || 0),
    ),
    paymentStats: {
      count: payments.length,
      income: payments
        .filter(payment => payment.status_pembayaran === "tercatat")
        .reduce((total, payment) => total + Number(payment.nominal_bayar), 0),
      paid: bills.filter(
        bill => Number(bill.nominal_tagihan) > 0
          && (paidByBill[bill.id] || 0) >= Number(bill.nominal_tagihan),
      ).length,
    },
  };
}
