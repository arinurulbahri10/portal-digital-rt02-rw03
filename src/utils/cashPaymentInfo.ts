import type { Bill, Cash, Family, Payment, Period } from "../types";

type DuesTypeSummary = { id: number; nama_iuran?: string | null };

export type CashPaymentInfo = {
  family: Family;
  details: { label: string; amount: number; billAmount: number }[];
  summary: string;
  receipt: string | null;
};

export function getCashPaymentInfo(
  item: Cash,
  payments: Payment[],
  bills: Bill[],
  families: Family[],
  periods: Period[],
  types: DuesTypeSummary[]
): CashPaymentInfo | null {
  const linkedPayments = payments.filter(payment =>
    item.pembayaran_iuran_id != null
      ? payment.id === item.pembayaran_iuran_id
      : item.pembayaran_iuran_batch_id != null && payment.batch_id === item.pembayaran_iuran_batch_id
  );
  const uniquePayments = Array.from(new Map(linkedPayments.map(payment => [payment.tagihan_iuran_id, payment])).values());
  const rows = uniquePayments.map(payment => {
    const bill = bills.find(candidate => candidate.id === payment.tagihan_iuran_id);
    const family = bill ? families.find(candidate => candidate.id_kk === bill.id_kk) : undefined;
    const period = bill ? periods.find(candidate => candidate.id === bill.periode_iuran_id) : undefined;
    const type = period ? types.find(candidate => candidate.id === period.jenis_iuran_id) : undefined;
    return { payment, bill, family, period, type };
  }).filter((row): row is {
    payment: Payment;
    bill: Bill;
    family: Family;
    period: Period;
    type: DuesTypeSummary;
  } => Boolean(row.bill && row.family && row.period && row.type));

  const familyIds = Array.from(new Set(rows.map(row => row.bill.id_kk)));
  if (!rows.length || familyIds.length !== 1) return null;

  const family = rows[0].family;
  const details = rows.map(row => ({
    label: [row.type.nama_iuran, row.period.nama_periode].filter(Boolean).join(" · "),
    amount: Number(row.payment.nominal_bayar) || 0,
    billAmount: Number(row.bill.nominal_tagihan) || 0
  }));
  const summary = details.length === 1 ? details[0].label : details.length + " jenis iuran";
  return { family, details, summary, receipt: rows[0].payment.nomor_bukti || null };
}
export function getCashDisplayDescription(
  item: Cash,
  info: CashPaymentInfo | null,
  categories: { id: number; nama_kategori: string }[]
): string {
  return info
    ? info.family.nama_kepala_keluarga + " — " + info.summary
    : item.keterangan || categories.find(category => category.id === item.kategori_id)?.nama_kategori || item.jenis_transaksi;
}
