import type { Cash, Category, Family } from "../types";

export function buildCashCsvRows(cash: Cash[], categories: Category[]): string[][] {
  return [
    ["Tanggal", "Kategori", "Jenis", "Keterangan", "Nominal", "Metode", "Status"],
    ...cash.map(item => [
      item.tanggal_transaksi,
      categories.find(category => category.id === item.kategori_id)?.nama_kategori || "",
      item.jenis_transaksi,
      item.keterangan || "",
      String(item.nominal),
      item.metode_pembayaran || "",
      item.status_transaksi
    ])
  ];
}

export function buildFamilyCsvRows(families: Family[]): string[][] {
  return [
    ["Kode KK", "Kepala Keluarga", "Blok", "Nomor Rumah", "Nomor HP", "Jenis Hunian", "Jumlah Anggota", "Status Hunian"],
    ...families.map(family => [
      family.kode_kk || "",
      family.nama_kepala_keluarga,
      family.blok || "",
      family.no_rumah || "",
      family.no_hp || "",
      family.jenis_hunian,
      String(family.jumlah_anggota),
      family.status_hunian
    ])
  ];
}
