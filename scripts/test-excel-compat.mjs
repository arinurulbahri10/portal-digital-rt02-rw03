import assert from "node:assert/strict";
import ExcelJS from "@xlvane/exceljs";

// Exercise the ExcelJS-compatible APIs used by the portal without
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
  ["Isi data pada sheet Data Keluarga. Hapus baris contoh sebelum impor."],
  ["Kolom wajib: nama_kepala_keluarga."],
]);
guide.getColumn(1).width = 100;
guide.getColumn(1).font = { size: 11 };
guide.getRow(1).font = { bold: true, size: 14, color: { argb: "FF315A78" } };

const buffer = await source.xlsx.writeBuffer();
assert.ok(buffer && buffer.byteLength > 0, "writeBuffer() must return XLSX bytes");

// Re-open the generated workbook, as the portal does when importing a file.
const imported = new ExcelJS.Workbook();
await imported.xlsx.load(buffer);
const dataSheet = imported.getWorksheet("Data Keluarga") || imported.worksheets[0];
assert.ok(dataSheet, "Data Keluarga worksheet must exist");
assert.equal(dataSheet.getRow(1).getCell(1).value, headers[0]);
assert.equal(dataSheet.getRow(2).getCell(1).value, "Contoh Kepala Keluarga");
assert.equal(dataSheet.getRow(2).getCell(6).value, 4);
assert.ok(imported.getWorksheet("Petunjuk"), "Petunjuk worksheet must exist");
assert.equal(dataSheet.getRow(1).font.bold, true, "Header formatting must persist");
assert.equal(dataSheet.views[0]?.ySplit, 1, "Frozen header row must persist");
assert.equal(dataSheet.getColumn(1).width, 30, "Data column width must persist");

const importedGuide = imported.getWorksheet("Petunjuk");
assert.equal(importedGuide.getColumn(1).width, 100, "Guide column width must persist");
assert.equal(importedGuide.getRow(1).font.bold, true, "Guide heading formatting must persist");

let populatedRows = 0;
let populatedCells = 0;
dataSheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
  if (rowNumber === 1) {
    let headerCells = 0;
    row.eachCell({ includeEmpty: false }, () => { headerCells += 1; });
    assert.equal(headerCells, headers.length, "Header eachCell() iteration must work");
    return;
  }
  let rowHasData = false;
  row.eachCell({ includeEmpty: false }, (cell) => {
    if (cell.value !== null && cell.value !== undefined && String(cell.value).trim() !== "") {
      rowHasData = true;
      populatedCells += 1;
    }
  });
  if (rowHasData) populatedRows += 1;
});
assert.equal(populatedRows, 1, "Import-style eachRow() must find one populated data row");
assert.equal(populatedCells, 6, "Import-style eachCell() must read populated cells");

console.log("PASS: portal template creation, both worksheets, styling, column widths, XLSX write/load, cell access, and import-style row/cell iteration.");
