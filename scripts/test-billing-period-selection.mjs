import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/utils/billingPeriodSelection.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleUrl = "data:text/javascript;base64," + Buffer.from(compiled).toString("base64");
const { calculateBillingPeriodSelection } = await import(moduleUrl);

const period = (id, start, status = "diterbitkan", fee = "Kas RT") => ({
  id, tanggal_mulai: start, tanggal_akhir: start, status_periode: status, nama_periode: fee,
});

test("mengelompokkan beberapa jenis iuran dalam bulan yang sama", () => {
  const result = calculateBillingPeriodSelection([
    period(2, "2027-01-15", "diterbitkan", "Iuran Kegiatan"),
    period(1, "2027-01-01", "diterbitkan", "Kas RT"),
    period(3, "2027-02-01", "draft", "Kas RT"),
  ], 2);
  assert.deepEqual(result.sortedPeriods.map((item) => item.id), [1, 3]);
  assert.deepEqual(result.selectedMonthPeriods.map((item) => item.id), [1, 2]);
  assert.equal(result.selectedPeriod.id, 2);
  assert.equal(result.selectedPeriodIndex, 0);
  assert.match(result.selectedMonthLabel.toLowerCase(), /januari/);
});

test("memilih bulan aktif terbaru sebagai default dan tetap mempertahankan record iuran", () => {
  const result = calculateBillingPeriodSelection([
    period(1, "2026-12-01", "diterbitkan"),
    period(2, "2027-01-01", "diterbitkan"),
    period(3, "2027-02-01", "draft"),
  ], null);
  assert.equal(result.selectedPeriod.id, 2);
  assert.deepEqual(result.selectedMonthPeriods.map((item) => item.id), [2]);
});

test("menggunakan periode non-draft terbaru jika tidak ada periode aktif", () => {
  const result = calculateBillingPeriodSelection([
    period(1, "2027-01-01", "ditutup"),
    period(2, "2027-02-01", "draft"),
  ], null);
  assert.equal(result.selectedPeriod.id, 1);
});

test("menggunakan draft terbaru jika seluruh periode masih draft", () => {
  const result = calculateBillingPeriodSelection([
    period(1, "2027-01-01", "draft"),
    period(2, "2027-02-01", "draft"),
  ], null);
  assert.equal(result.selectedPeriod.id, 2);
});

test("mengembalikan keadaan kosong tanpa periode", () => {
  const result = calculateBillingPeriodSelection([], null);
  assert.equal(result.selectedPeriod, null);
  assert.equal(result.selectedPeriodIndex, -1);
  assert.deepEqual(result.selectedMonthPeriods, []);
  assert.equal(result.selectedMonthLabel, "");
});
