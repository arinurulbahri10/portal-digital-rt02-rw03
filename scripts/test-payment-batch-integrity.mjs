import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

async function loadTypeScriptModule(relativePath) {
  const source = await readFile(new URL(relativePath, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));
}

const [{ mapBatchPaymentDetails }, { calculatePaidByBill }, { calculateSelectedPaymentItems }] =
  await Promise.all([
    loadTypeScriptModule("../src/utils/batchPaymentMapper.ts"),
    loadTypeScriptModule("../src/utils/paymentTotals.ts"),
    loadTypeScriptModule("../src/utils/selectedPayment.ts"),
  ]);

test("memetakan setiap rincian batch ke tagihan asal tanpa kehilangan identitas batch", () => {
  const rows = mapBatchPaymentDetails(
    [
      { id: 11, pembayaran_batch_id: 7, tagihan_iuran_id: 101, nominal_bayar: 25000 },
      { id: 12, pembayaran_batch_id: 7, tagihan_iuran_id: 202, nominal_bayar: 15000 },
    ],
    [{
      id: 7, tanggal_bayar: "2027-01-15", metode_pembayaran: "tunai",
      status_pembayaran: "tercatat", nomor_kwitansi: "KWT-7",
    }],
  );

  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map(row => row.tagihan_iuran_id), [101, 202]);
  assert.deepEqual(rows.map(row => row.nominal_bayar), [25000, 15000]);
  assert.ok(rows.every(row => row.batch_id === 7));
  assert.ok(rows.every(row => row.nomor_bukti === "KWT-7"));
  assert.ok(rows.every(row => row.id < 0));
});

test("mengabaikan rincian batch yang header-nya tidak ditemukan", () => {
  const rows = mapBatchPaymentDetails(
    [{ id: 1, pembayaran_batch_id: 999, tagihan_iuran_id: 101, nominal_bayar: 10000 }],
    [],
  );
  assert.deepEqual(rows, []);
});

test("menghitung pembayaran langsung dan batch tercatat, tetapi mengabaikan pembatalan", () => {
  const paid = calculatePaidByBill([
    { id: 1, tagihan_iuran_id: 101, nominal_bayar: 10000, status_pembayaran: "tercatat" },
    { id: -11, batch_id: 7, tagihan_iuran_id: 101, nominal_bayar: 15000, status_pembayaran: "tercatat" },
    { id: -12, batch_id: 8, tagihan_iuran_id: 101, nominal_bayar: 5000, status_pembayaran: "dibatalkan" },
    { id: -13, batch_id: 7, tagihan_iuran_id: 202, nominal_bayar: 7000, status_pembayaran: "tercatat" },
  ]);

  assert.equal(paid[101], 25000);
  assert.equal(paid[202], 7000);
});

test("menghitung sisa dan nominal cicilan terpisah untuk setiap tagihan", () => {
  const result = calculateSelectedPaymentItems(
    [
      { id: 101, id_kk: 1, periode_iuran_id: 1, nominal_tagihan: 100000 },
      { id: 202, id_kk: 1, periode_iuran_id: 2, nominal_tagihan: 50000 },
    ],
    { 101: 25000, 202: 0 },
    { 101: "30000", 202: "10000" },
    [
      { id: 1, nama_periode: "Januari 2027", jenis_iuran_id: 1 },
      { id: 2, nama_periode: "Kegiatan 2027", jenis_iuran_id: 2 },
    ],
    [
      { id: 1, nama_iuran: "Kas RT" },
      { id: 2, nama_iuran: "Iuran Kegiatan" },
    ],
  );

  assert.deepEqual(result.items.map(item => item.remaining), [75000, 50000]);
  assert.deepEqual(result.items.map(item => item.after), [45000, 40000]);
  assert.equal(result.remaining, 125000);
  assert.equal(result.amount, 40000);
  assert.equal(result.after, 85000);
});
