export const REPORT_PDF_COLUMN_WIDTHS = [10, 22, 65, 35, 22, 28] as const;

export const REPORT_PDF_HEADERS = [
  "No.",
  "Tanggal",
  "Uraian / Keterangan",
  "Kategori",
  "Metode",
  "Jumlah"
] as const;

export const REPORT_PDF_NOTES = [
  "Laporan disusun berdasarkan transaksi Buku Kas dengan status tercatat.",
  "Saldo akhir merupakan saldo awal ditambah penerimaan kas dan dikurangi pengeluaran kas sampai dengan periode laporan yang dipilih.",
  "Nomor bukti tidak ditampilkan pada tabel ini karena data transaksi Buku Kas yang tersedia untuk ekspor tidak menyediakan kolom nomor bukti tersendiri."
] as const;
