import { ChevronRight } from "lucide-react";
import type { Bill, Period } from "../types";
import { money } from "../utils/format";

type Props = { bills: Bill[]; familyName: string; familyCode: string; periods: Period[]; paidByBill: Record<number, number>; today: string; onOpenBill: (id: number) => void };

export function BillingFamilyPeriodCard({ bills, familyName, familyCode, periods, paidByBill, today, onOpenBill }: Props) {
  const total = bills.reduce((sum, bill) => sum + Number(bill.nominal_tagihan || 0), 0);
  const paid = bills.reduce((sum, bill) => sum + Number(paidByBill[bill.id] || 0), 0);
  const remaining = Math.max(0, total - paid);
  const overdue = bills.some(bill => Math.max(0, Number(bill.nominal_tagihan) - Number(paidByBill[bill.id] || 0)) > 0 && Boolean(bill.tanggal_jatuh_tempo) && bill.tanggal_jatuh_tempo! < today);
  const status = remaining === 0 ? "Lunas" : overdue ? "Terlambat" : paid > 0 ? "Pembayaran Sebagian" : "Belum Bayar";
  const statusClass = remaining === 0 ? "payment-paid" : overdue ? "payment-overdue" : paid > 0 ? "payment-partial" : "payment-unpaid";
  return <article className="billing-family-group-card">
    <div className="billing-family-group-head"><span className="billing-family-avatar">{familyName.trim().split(/\\s+/).slice(0,2).map(value=>value[0]).join("").toUpperCase()}</span><div className="billing-family-group-identity"><b>{familyName}</b><small>{familyCode} · {bills.length} jenis iuran</small></div><span className={"status-pill "+statusClass}>{status}</span></div>
    <div className="billing-family-group-items">{bills.map(bill=>{const period=periods.find(item=>item.id===bill.periode_iuran_id);const billPaid=Number(paidByBill[bill.id]||0);const billRemaining=Math.max(0,Number(bill.nominal_tagihan)-billPaid);return <button type="button" className="billing-family-group-item" key={bill.id} onClick={()=>onOpenBill(bill.id)}><span><b>{period?.nama_periode || "Jenis iuran"}</b><small>Tagihan {money(bill.nominal_tagihan)} · Terbayar {money(billPaid)} · Sisa {money(billRemaining)}</small></span><ChevronRight size={17}/></button>;})}</div>
    <div className="billing-family-group-total"><div><small>Total Tagihan</small><b>{money(total)}</b></div><div><small>Terbayar</small><b className="payment-paid-text">{money(paid)}</b></div><div><small>Sisa Tagihan</small><b className={remaining>0?"payment-unpaid-text":""}>{money(remaining)}</b></div></div>
  </article>;
}
