# Audit Akhir Statis SQL — Rancangan Empat Kantong Kas
Tanggal: 8 Desember 2026
Status: **Audit statis selesai; belum siap diterapkan**

## Ruang lingkup
Pemeriksaan dilakukan pada empat draft SQL dan pembacaan metadata/database Supabase secara read-only. Tidak ada DDL, DML, migration, atau perubahan data yang dijalankan.

## Hasil yang terkonfirmasi
1. Trigger aktif pada database untuk pembayaran satuan dan gabungan masih sesuai nama yang dirujuk draft:
   - `trg_pembayaran_ke_buku_kas` — AFTER INSERT pembayaran satuan.
   - `trg_pembayaran_batch_ke_buku_kas` — AFTER INSERT pembayaran batch.
   - `trg_sinkron_pembatalan_pembayaran_kas` — AFTER UPDATE status pembayaran satuan.
   - `trg_pembatalan_pembayaran_batch_ke_kas` — AFTER UPDATE status batch.
2. RPC pembayaran satuan mengunci baris tagihan dengan `FOR UPDATE`; RPC batch empat parameter juga mengunci baris tagihan.
3. Frontend saat ini memanggil RPC batch empat parameter dengan tanggal pembayaran. Fungsi tersebut menolak tanggal sebelum 1 Januari 2027.
4. Pemeriksaan read-only sumber transaksi kas pada database saat audit:
   - Grup referensi pembayaran satuan duplikat: **0**
   - Grup referensi pembayaran batch duplikat: **0**
   - Pembayaran satuan berstatus tercatat tanpa baris kas: **0**
   - Batch berstatus tercatat tanpa baris kas: **0**
5. Berdasarkan temuan tersebut, draft foundation ditambah unique partial indexes untuk mencegah satu pembayaran menghasilkan lebih dari satu baris kas.
6. RPC transfer diperkuat dengan satu catatan audit `audit_logs` dalam transaksi yang sama. Jika audit gagal, transfer harus ikut rollback.

## Temuan yang wajib dibereskan sebelum migration
### 1. Penguncian baris tagihan pada pembayaran batch
RPC batch saat ini mengunci tagihan mengikuti urutan item JSON yang dikirim. Dua batch bersamaan dengan tagihan yang sama tetapi urutan berbeda berpotensi deadlock. Sebelum penerapan, ubah pola validasi/lock agar tagihan dikunci berdasarkan ID menaik, lalu proses detail sesuai kebutuhan.

### 2. Batas tanggal UI dan server
UI pembayaran masih mengizinkan tanggal mulai 1 Desember 2026, sedangkan RPC batch empat parameter menolak sebelum 1 Januari 2027. Perlu satu keputusan konsisten. Jangan menghapus atau mengubah data uji Desember tanpa instruksi eksplisit.

### 3. Uji PostgreSQL terisolasi
Draft belum diuji eksekusi sintaks dan perilakunya pada database disposable. Uji wajib mencakup:
- insert pembayaran satuan dan batch menghasilkan tepat satu transaksi kas;
- pengeluaran bersamaan dengan pembayaran;
- transfer berlawanan arah secara bersamaan;
- pembatalan satuan/batch, audit, dan saldo negatif;
- rollback ketika validasi atau audit gagal;
- hak akses authenticated/anon dan RLS.

### 4. Rekonsiliasi transaksi lama
Transaksi lama akan tetap memiliki `kantong_kas_id = NULL`. Tidak boleh dialokasikan secara otomatis. Saldo tiap kantong tidak boleh dinyatakan sebagai rekonsiliasi penuh dengan saldo historis sebelum setiap transaksi lama ditinjau dan dialokasikan berdasarkan bukti.

### 5. Cutover frontend
RPC lama enam parameter harus tetap tersedia sampai form Buku Kas berpindah ke RPC pocket-aware dan lolos preview. Jangan mengaktifkan skema baru lebih dulu karena jalur lama belum mewajibkan pilihan kantong.

### 6. Laporan dan audit transfer
Perlu uji kompatibilitas view laporan gabungan. Transfer dicatat di tabel tersendiri, bukan sebagai pemasukan/pengeluaran, dan kini dirancang memiliki audit log. Tidak ada fitur pembatalan transfer dalam lingkup saat ini; tabel transfer harus tetap tidak dapat diubah langsung oleh klien.

## Status tahapan
| Tahap | Status |
|---|---|
| Perumusan aturan empat kantong | Selesai |
| Rancangan schema dan RPC | Selesai sebagai draft |
| Konsolidasi empat draft SQL | Selesai |
| Audit statis terhadap definisi dan trigger live | Selesai |
| Uji sintaks di database disposable | Belum |
| Uji konkurensi, rollback, RLS | Belum |
| Integrasi frontend dan preview | Belum |
| Persetujuan migration produksi | Belum |

## Kesimpulan
Rancangan sudah melewati pemeriksaan statis awal dan beberapa pengaman telah ditambahkan, tetapi **belum layak diterapkan ke Supabase produksi**. Tahap berikutnya adalah memperbaiki urutan lock batch dan menyepakati tanggal transaksi, lalu melakukan pengujian di lingkungan PostgreSQL terisolasi. Tidak ada perubahan pada Supabase, branch main, atau deployment.
