# Matriks Pengujian Empat Kantong Kas

Status: rancangan skenario; belum dieksekusi.
Branch: `feature/kantong-kas`.

## Data awal dan tanggal
- Empat kantong dimulai dari saldo Rp0: Iuran Warga, Iuran Warung, Operasional, Sosial.
- Tidak ada saldo awal buatan atau impor saldo perkiraan.
- 1–31 Desember 2026 hanya data uji; operasional nyata mulai 1 Januari 2027.
- Penanda DATA UJI hanya muncul pada detail/keterangan transaksi Desember, bukan kartu Dashboard.
- Penghapusan data uji Desember dilakukan secara terkontrol setelah pemeriksaan/rekonsiliasi; tidak ada penghapusan otomatis.

## Skenario wajib

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| KAS-001 | Membuka empat kantong pertama kali | Masing-masing saldo Rp0; total Rp0 |
| KAS-002 | Pemasukan manual ke Iuran Warung/Operasional/Sosial | Tercatat hanya pada kantong yang dipilih |
| KAS-003 | Pemasukan manual ke Iuran Warga | Ditolak oleh server |
| KAS-004 | Membuat/menerbitkan periode tagihan tanpa pembayaran | Tidak menambah saldo kas |
| KAS-005 | Pembayaran iuran tunggal | Otomatis menambah Kas Iuran Warga satu kali |
| KAS-006 | Pembayaran iuran batch | Total batch masuk ke Kas Iuran Warga satu kali |
| KAS-007 | Pembayaran sebagian | Hanya nominal yang diterima yang masuk kas |
| KAS-008 | Pengeluaran dari kantong terpilih | Saldo kantong berkurang; kantong lain tidak berubah |
| KAS-009 | Pengeluaran melebihi saldo | Ditolak tanpa perubahan data |
| KAS-010 | Transfer antar-kantong | Saldo asal turun dan tujuan naik; total gabungan tetap |
| KAS-011 | Transfer melebihi saldo / tujuan sama dengan asal | Ditolak tanpa perubahan data |
| KAS-012 | Dua transfer berlawanan arah secara bersamaan | Tidak deadlock; saldo konsisten |
| KAS-013 | Dua pengeluaran bersamaan dari satu kantong | Tidak bisa menghabiskan saldo melebihi jumlah tersedia |
| KAS-014 | Pembayaran bersamaan dengan pengeluaran/transfer | Tidak ada overspending; seluruh perubahan terserialisasi |
| KAS-015 | Batch berisi tagihan dalam urutan ID berbeda | Lock tagihan selalu ascending; tidak deadlock |
| KAS-016 | JSON batch malformed/duplikat/nominal tidak valid | Ditolak sebelum ada pembayaran yang tersimpan |
| KAS-017 | Pembatalan pembayaran tunggal/batch dengan alasan | Baris kas terkait menjadi dibatalkan, tidak dihapus; audit tercatat |
| KAS-018 | Pembatalan membuat Kas Iuran Warga negatif | Pembatalan tetap berhasil; saldo negatif terlihat di ringkasan |
| KAS-019 | Pembatalan berulang atau tanpa alasan | Ditolak |
| KAS-020 | Transaksi historis tanpa kantong | Tetap belum dialokasikan; tidak dimasukkan ke saldo kantong secara spekulatif |
| KAS-021 | Tanggal transaksi Desember 2026 | Bisa untuk pengujian dan detail menampilkan penanda DATA UJI |
| KAS-022 | Tanggal operasional mulai 1 Januari 2027 | Diterima; tampil tanpa penanda uji |
| KAS-023 | Tanggal sebelum 1 Desember 2026 | Ditolak oleh jalur transaksi baru |
| KAS-024 | Laporan gabungan dan laporan per kantong | Transfer tidak dihitung sebagai pemasukan/pengeluaran; total konsisten |
| KAS-025 | Pengguna tanpa peran staf / anon | Tidak dapat membaca atau menulis data kantong |
| KAS-026 | Pembatalan/transfer gagal di tengah proses | Seluruh transaksi dan audit rollback secara atomik |

## Persyaratan pengujian teknis
- Jalankan hanya pada database lokal/disposable yang tidak berisi data produksi.
- Uji fungsi sebagai role `authenticated` dan skenario staf/non-staf.
- Periksa grants, RLS, owner fungsi SECURITY DEFINER, dan `search_path`.
- Jalankan tes konkurensi dengan dua atau lebih sesi PostgreSQL.
- Verifikasi trigger tunggal dan batch, pembatalan, view lama, dan laporan.
- Build frontend dan uji preview mobile/desktop setelah backend siap.
- Simpan bukti hasil per skenario; jangan menandai lulus sebelum benar-benar dijalankan.

## Batas perubahan
Tidak ada perubahan pada Supabase produksi, branch main, merge, atau deployment tanpa persetujuan eksplisit.
