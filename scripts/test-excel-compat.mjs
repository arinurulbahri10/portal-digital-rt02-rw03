import assert from "node:assert/strict";
import ExcelJS from "@xlvane/exceljs";

// Exercise the exact ExcelJS-compatible APIs used by the portal without
// connecting to Supabase or changing any resident data.
const headers = [
  "nama_kepala_keluarga",
  "blok",
  "no_rumah",
  "no_hp",
  "jenis_hunian",
  "jumlah_anggota",
  "status_hunian",
  "catatan",
];

const source = new ExcelJS.Workbook();
const sheet = source.addWorksheet("Data Keluarga");
sheet.addRow([...headers]);
sheet.addRow(["Contoh Kepala Keluarga", "A", "01", "", "tetap", 4, "aktif", ""]);
sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF315A78" } };
sheet.columns = headers.map((header, index) => ({
  header,
  key: header,
  width: [30, 12, 14, 18, 18, 18, 18, 30][index],
}));
sheet.views = [{ state: "frozen", ySplit: 1 }];

const guide = source.addWorksheet("Petunjuk");
guide.addRows([
  ["PETUNJUK IMPOR DATA KELUARGA"],
  ["Hapus baris contoh sebelum impor."],
]);

const buffer = await source.xlsx.writeBuffer();
assert.ok(buffer && buffer.byteLength > 0, "writeBuffer() must return XLSX bytes");

// Re-open the generated workbook, as the portal does when importing a file.
const imported = new ExcelJS.Workbook();
await imported.xlsx.load(buffer);
const dataSheet = imported.getWorksheet("Data Keluarga");
assert.ok(dataSheet, "Data Keluarga worksheet must exist");
assert.equal(dataSheet.getRow(1).getCell(1).value, headers[0]);
assert.equal(dataSheet.getRow(2).getCell(1).value, "Contoh Kepala Keluarga");
assert.equal(dataSheet.getRow(2).getCell(6).value, 4);
assert.ok(imported.getWorksheet("Petunjuk"), "Petunjuk worksheet must exist");
assert.equal(dataSheet.getRow(1).font.bold, true, "Header formatting must persist");
assert.equal(dataSheet.views[0]?.ySplit, 1, "Frozen header row must persist");

let populatedRows = 0;
dataSheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
  if (rowNumber > 1 && row.getCell(1).value) populatedRows += 1;
});
assert.equal(populatedRows, 1, "Import-style row iteration must find the populated data row");

console.log("PASS: XLSX template creation, styling, worksheet lookup, load(), cell values, and row iteration.");
