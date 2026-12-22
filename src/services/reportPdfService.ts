import { jsPDF } from "jspdf";
import type { Cash, Category } from "../types";
import { dateID, formatOfficialAddress, money } from "../utils/format";
import { REPORT_PDF_COLUMN_WIDTHS, REPORT_PDF_HEADERS, REPORT_PDF_NOTES } from "../constants/reports";

type RtSettings = {
  nomor_rt?: string;
  nomor_rw?: string;
  nama_kelurahan?: string;
  nama_kecamatan?: string;
  nama_kabupaten_kota?: string;
  nama_provinsi?: string;
  alamat_sekretariat?: string;
} | null;

type RtOfficer = { jabatan: string; nama_petugas?: string | null };

type ExportCashReportPdfInput = {
  reportCash: Cash[];
  reportMonth: string;
  reportOpening: number;
  reportIncome: number;
  reportExpense: number;
  reportClosing: number;
  settings: RtSettings;
  officers: RtOfficer[];
  categories: Category[];
  cashDisplayDescription: (item: Cash) => string;
};

export async function exportCashReportPdf({
  reportCash, reportMonth, reportOpening, reportIncome, reportExpense,
  reportClosing, settings, officers, categories, cashDisplayDescription,
}: ExportCashReportPdfInput): Promise<void> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210, pageHeight = 297, margin = 14, contentWidth = 182;
  const ink: [number, number, number] = [24, 32, 44];
  const muted: [number, number, number] = [75, 85, 99];
  const line: [number, number, number] = [185, 193, 204];
  const pale: [number, number, number] = [241, 244, 248];
  const rt = settings?.nomor_rt || "02";
  const rw = settings?.nomor_rw || "03";
  const periodLabel = reportMonth === "semua"
    ? "Seluruh periode pencatatan"
    : new Date(reportMonth + "-01T00:00:00").toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const printed = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  const dates = reportCash.map(x => x.tanggal_transaksi).filter(Boolean).sort();
  const dateRange = dates.length
    ? (dates[0] === dates[dates.length - 1] ? dateID(dates[0]) : dateID(dates[0]) + " s.d. " + dateID(dates[dates.length - 1]))
    : "Tidak ada transaksi";
  const fmt = (n: number) => money(n).replace(/\u00a0/g, " ");
  let y = 16;

  const setText = (value: string, x: number, yy: number, size = 8, bold = false, align?: "left" | "center" | "right") => {
    doc.setTextColor(ink[0], ink[1], ink[2]);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.text(value, x, yy, align ? { align } : undefined);
  };
  const addPage = () => { doc.addPage(); y = 17; };
  const ensure = (height: number) => { if (y + height > pageHeight - 21) addPage(); };
  const section = (label: string) => {
    ensure(12);
    doc.setFillColor(pale[0], pale[1], pale[2]);
    doc.rect(margin, y, contentWidth, 8, "F");
    doc.setDrawColor(line[0], line[1], line[2]);
    doc.rect(margin, y, contentWidth, 8);
    setText(label.toUpperCase(), margin + 3, y + 5.4, 8.5, true);
    y += 12;
  };
  const summaryRow = (label: string, value: string, emphasis = false) => {
    ensure(8);
    doc.setDrawColor(line[0], line[1], line[2]);
    doc.line(margin, y + 2, margin + contentWidth, y + 2);
    setText(label, margin + 2, y + 7, 8.5, emphasis);
    setText(value, margin + contentWidth - 2, y + 7, 8.5, true, "right");
    y += 8;
  };

  // Kop surat dan identitas dokumen hanya pada halaman pertama.
  setText("RUKUN TETANGGA " + rt + " / RUKUN WARGA " + rw, pageWidth / 2, y, 12, true, "center"); y += 6;
  setText("Kelurahan " + (settings?.nama_kelurahan || "Pabuaran") + " · Kecamatan " + (settings?.nama_kecamatan || "Cibinong"), pageWidth / 2, y, 8.5, false, "center"); y += 5;
  setText("Kabupaten " + (settings?.nama_kabupaten_kota || "Bogor") + " · Provinsi " + (settings?.nama_provinsi || "Jawa Barat"), pageWidth / 2, y, 8.5, false, "center"); y += 5;
  setText("Alamat Sekretariat: " + formatOfficialAddress(settings?.alamat_sekretariat || "", rt, rw), pageWidth / 2, y, 8, false, "center"); y += 5;
  doc.setDrawColor(ink[0], ink[1], ink[2]); doc.setLineWidth(0.65);
  doc.line(margin, y, pageWidth - margin, y); y += 9;

  setText("LAPORAN PERTANGGUNGJAWABAN KEUANGAN", pageWidth / 2, y, 13, true, "center"); y += 6;
  setText("RT " + rt + " / RW " + rw, pageWidth / 2, y, 9, true, "center"); y += 5;
  setText("Periode: " + periodLabel, pageWidth / 2, y, 8.5, false, "center"); y += 4.5;
  setText("Rentang transaksi: " + dateRange, pageWidth / 2, y, 7.5, false, "center"); y += 4.5;
  setText("Tanggal cetak: " + printed, pageWidth / 2, y, 7.5, false, "center"); y += 9;

  section("I. Ringkasan Posisi Kas");
  summaryRow("Saldo awal", fmt(reportOpening));
  summaryRow("Total penerimaan kas", fmt(reportIncome));
  summaryRow("Total pengeluaran kas", fmt(reportExpense));
  summaryRow("Saldo akhir", fmt(reportClosing), true);
  y += 5;

  const widths = REPORT_PDF_COLUMN_WIDTHS;
  const headers = REPORT_PDF_HEADERS;
  const drawTableHeader = (continued = false) => {
    doc.setFillColor(pale[0], pale[1], pale[2]);
    doc.rect(margin, y, contentWidth, 8, "F");
    doc.setDrawColor(line[0], line[1], line[2]);
    doc.rect(margin, y, contentWidth, 8);
    let x = margin;
    headers.forEach((label, i) => {
      setText(label, x + 1.3, y + 5.3, 7.1, true);
      x += widths[i];
    });
    y += 8;
    if (continued) {
      setText("(lanjutan)", pageWidth - margin, y - 1, 6.5, false, "right");
      y += 2;
    }
  };
  const drawLedger = (label: string, rows: Cash[], total: number) => {
    section(label);
    drawTableHeader();
    if (!rows.length) {
      setText("Tidak ada transaksi pada periode laporan.", margin + 2, y + 5, 7.5);
      y += 9;
    } else {
      rows.forEach((item, index) => {
        const category = categories.find(c => c.id === item.kategori_id)?.nama_kategori || "—";
        const cells = [
          String(index + 1), dateID(item.tanggal_transaksi),
          cashDisplayDescription(item), category,
          item.metode_pembayaran || "—", fmt(Number(item.nominal)),
        ];
        const wrapped = cells.map((cell, i) => doc.splitTextToSize(String(cell), widths[i] - 3));
        const rowLines = Math.max(1, ...wrapped.map(parts => parts.length));
        const rowHeight = Math.max(8, rowLines * 3.8 + 3);
        if (y + rowHeight > pageHeight - 25) {
          addPage();
          setText(label.toUpperCase() + " (LANJUTAN)", margin, y, 8, true);
          y += 5;
          drawTableHeader(true);
        }
        let x = margin;
        wrapped.forEach((parts, i) => {
          const shown = parts.slice(0, 5);
          doc.setFont("helvetica", i === 5 ? "bold" : "normal");
          doc.setFontSize(7.1);
          doc.setTextColor(ink[0], ink[1], ink[2]);
          if (i === 5) doc.text(String(cells[i]), x + widths[i] - 1.5, y + 4.5, { align: "right" });
          else doc.text(shown, x + 1.3, y + 4.5);
          x += widths[i];
        });
        doc.setDrawColor(line[0], line[1], line[2]);
        doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
        y += rowHeight;
      });
    }
    if (y + 11 > pageHeight - 22) {
      addPage();
      setText(label.toUpperCase() + " (REKAP)", margin, y, 8, true);
      y += 5;
    }
    doc.setFillColor(pale[0], pale[1], pale[2]);
    doc.rect(margin, y, contentWidth, 8, "F");
    setText("JUMLAH " + label.replace(/^[IVX]+\.\s*/, "").toUpperCase(), margin + 3, y + 5.3, 7.8, true);
    setText(fmt(total), pageWidth - margin - 2, y + 5.3, 8, true, "right");
    y += 12;
  };

  drawLedger("II. Laporan Penerimaan Kas", reportCash.filter(x => x.jenis_transaksi === "pemasukan"), reportIncome);
  drawLedger("III. Laporan Pengeluaran Kas", reportCash.filter(x => x.jenis_transaksi === "pengeluaran"), reportExpense);

  section("IV. Rekapitulasi Keuangan");
  summaryRow("Saldo awal", fmt(reportOpening));
  summaryRow("(+) Penerimaan kas", fmt(reportIncome));
  summaryRow("(-) Pengeluaran kas", fmt(reportExpense));
  summaryRow("Saldo akhir", fmt(reportClosing), true);
  y += 4;

  section("V. Catatan");
  REPORT_PDF_NOTES.forEach((note, index) => {
    const noteLines = doc.splitTextToSize((index + 1) + ". " + note, contentWidth - 4);
    ensure(noteLines.length * 3.8 + 4);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(muted[0], muted[1], muted[2]);
    doc.text(noteLines, margin + 2, y + 4);
    y += noteLines.length * 3.8 + 4;
  });

  // Blok pengesahan dijaga tetap utuh pada satu halaman.
  if (y + 49 > pageHeight - 22) addPage();
  y += 8;
  const place = settings?.nama_kelurahan || "Pabuaran";
  setText(place + ", " + printed, pageWidth - margin, y, 8, false, "right"); y += 8;
  setText("Mengetahui,", 58, y, 8, false, "center");
  setText("Bendahara,", 152, y, 8, false, "center"); y += 5;
  setText("Ketua RT " + rt, 58, y, 8, true, "center");
  setText("RT " + rt + " / RW " + rw, 152, y, 8, true, "center"); y += 23;
  doc.setDrawColor(ink[0], ink[1], ink[2]);
  doc.line(32, y, 84, y); doc.line(126, y, 178, y); y += 5;
  setText(officers.find(o => o.jabatan === "Ketua RT")?.nama_petugas || "____________________", 58, y, 8, false, "center");
  setText(officers.find(o => o.jabatan === "Bendahara")?.nama_petugas || "____________________", 152, y, 8, false, "center");

  // Footer dan nomor halaman otomatis untuk seluruh halaman.
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    doc.setDrawColor(line[0], line[1], line[2]);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(muted[0], muted[1], muted[2]);
    doc.text("Portal Digital RT " + rt + " / RW " + rw + " · Laporan Pertanggungjawaban Keuangan", margin, pageHeight - 9);
    doc.text("Halaman " + page + " dari " + pageCount, pageWidth - margin, pageHeight - 9, { align: "right" });
  }

  const filename = "Laporan-Keuangan-RT" + rt + "-RW" + rw + "-" + (reportMonth === "semua" ? "Semua-Periode" : reportMonth) + ".pdf";
  const blob = doc.output("blob");
  const file = new File([blob], filename, { type: "application/pdf" });
  try {
    if (typeof navigator !== "undefined" && navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Laporan Keuangan RT" });
      return;
    }
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
