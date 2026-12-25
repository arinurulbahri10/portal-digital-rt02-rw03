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
  const overdueBills: Bill[] = [];
  const householdGroups = new Map<number, Bill[]>();
  for (const bill of selectedPeriodBills) {
    const group = householdGroups.get(bill.id_kk) || [];
    group.push(bill);
    householdGroups.set(bill.id_kk, group);
  }

  let paid = 0;
  let partial = 0;
  let unpaid = 0;
  let remaining = 0;
  let overdueAmount = 0;

  for (const householdBills of householdGroups.values()) {
    let householdTotal = 0;
    let householdPaid = 0;
    let householdRemaining = 0;
    let firstOverdueBill: Bill | null = null;

    for (const bill of householdBills) {
      const amountPaid = Number(paidByBill[bill.id] || 0);
      const billRemaining = getBillRemaining(bill, amountPaid);
      householdTotal += Number(bill.nominal_tagihan || 0);
      householdPaid += amountPaid;
      householdRemaining += billRemaining;
      remaining += billRemaining;

      if (billRemaining > 0 && Boolean(bill.tanggal_jatuh_tempo) && bill.tanggal_jatuh_tempo! < today) {
        firstOverdueBill ||= bill;
        overdueAmount += billRemaining;
      }
    }

    if (householdRemaining === 0) paid += 1;
    else if (householdPaid > 0) partial += 1;
    else unpaid += 1;

    if (firstOverdueBill) overdueBills.push(firstOverdueBill);
  }

  const openPaymentBills: Bill[] = [];
  let fullyPaidBills = 0;
  for (const bill of bills) {
    const amountPaid = paidByBill[bill.id] || 0;
    const nominal = Number(bill.nominal_tagihan);

    if (nominal > amountPaid) openPaymentBills.push(bill);
    if (nominal > 0 && amountPaid >= nominal) fullyPaidBills += 1;
  }

  let income = 0;
  for (const payment of payments) {
    if (payment.status_pembayaran === "tercatat") {
      income += Number(payment.nominal_bayar);
    }
  }

  return {
    overdueBills,
    billSummary: {
      total: householdGroups.size,
      paid,
      partial,
      unpaid,
      remaining,
      overdueAmount,
      overdueCount: overdueBills.length,
    },
    openPaymentBills,
    paymentStats: {
      count: payments.length,
      income,
      paid: fullyPaidBills,
    },
  };
}
