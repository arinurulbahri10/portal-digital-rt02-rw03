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


## Tindak lanjut setelah audit — 8 Desember 2026

Draft tambahan dibuat: `docs/sql/kantong-kas-payment-batch-lock-order-draft.sql`. Kedua overload private `catat_pembayaran_iuran_batch` kini dirancang untuk:
1. memvalidasi bahwa input berupa array dan tidak melebihi batas 100 item;
2. menolak ID tagihan ganda sebelum mengambil lock;
3. mengunci semua baris tagihan menurut ID menaik, terlepas dari urutan item JSON;
4. melanjutkan validasi dan pencatatan sesuai alur yang sudah ada.

File konsolidasi diperbarui untuk memasukkan draft tersebut. **Ini baru perubahan dokumen SQL di branch GitHub, belum dieksekusi atau diuji di PostgreSQL disposable.** Karena itu, deadlock belum dapat dinyatakan sudah teratasi secara teruji.

### Keputusan tanggal masih diperlukan

RPC batch empat parameter di server menolak tanggal sebelum 1 Januari 2027, sementara UI masih mengizinkan tanggal mulai Desember 2026. Aturan transaksi operasional yang sudah ditetapkan adalah mulai Januari 2027, tetapi Desember 2026 juga pernah disepakati sebagai data uji sementara. Jangan ubah batas server atau UI sebelum pilihan ini dikonfirmasi agar data uji dan aturan operasional tidak saling bertentangan.


## Keputusan tanggal dan penyesuaian draft — 8 Desember 2026

Pengguna mengonfirmasi bahwa **Desember 2026 hanya untuk data uji coba**, sedangkan **data operasional sesungguhnya dimulai 1 Januari 2027**.

Draft RPC transaksi manual, transfer, dan pembayaran batch empat parameter diselaraskan agar menerima tanggal uji mulai 1 Desember 2026. Batas tanggal minimum operasional tetap 1 Januari 2027 sebagai aturan pelaporan dan penggunaan nyata.

Penting: izin tanggal Desember tidak dengan sendirinya memberi penanda bahwa baris tersebut data uji. Frontend dan laporan masih harus membedakan data uji Desember dari transaksi operasional Januari dan seterusnya. Jangan menghapus data uji otomatis.

Status:
- [x] Keputusan tanggal dikonfirmasi.
- [x] Draft validasi tanggal diperbarui dan file konsolidasi disegarkan.
- [ ] Tambahkan perlakuan visual/filter data uji pada frontend dan laporan.
- [ ] Uji seluruh SQL di database disposable.
- [ ] Uji konkurensi, rollback, RLS, dan audit.
- [ ] QA preview sebelum mempertimbangkan migration produksi.


## Keputusan tampilan data uji — 8 Desember 2026
Penanda `DATA UJI – Desember 2026` hanya ditampilkan pada keterangan/detail transaksi terkait. Tidak ada label, badge, atau banner DATA UJI pada Dashboard. Penyesuaian ini bersifat presentasi dan tidak boleh mengubah perhitungan keuangan.


## Audit statis lanjutan dan koreksi — 8 Desember 2026

Pemeriksaan menemukan dua ketidaksesuaian yang telah diperbaiki pada draft:
1. Constraint tanggal `transfer_kas` sebelumnya masih mulai 2027-01-01, sehingga akan menolak transfer uji Desember meskipun RPC mengizinkannya. Constraint kini diselaraskan ke 2026-12-01.
2. Validasi JSON pada dua overload RPC pembayaran batch sebelumnya menggabungkan pemeriksaan tipe array dan `jsonb_array_length` dalam satu kondisi OR. Validasi kini dipisah agar tipe diperiksa lebih dulu, lalu setiap elemen dipastikan objek dengan ID tagihan dan nominal berformat angka sebelum cast/lock dilakukan. Pemeriksaan duplikat tetap dilakukan sebelum lock.

Verifikasi integritas file setelah koreksi:
- Draft batch payment kembali berukuran ringkas dan memuat tepat dua overload yang dimaksud.
- Kedua overload memiliki validasi tipe array yang terpisah.
- Tidak ada lagi kondisi lama yang memanggil `jsonb_array_length` bersamaan dengan pemeriksaan tipe array.
- Draft transfer kini menerima tanggal uji mulai 1 Desember 2026.

Batas verifikasi:
- Lingkungan eksekusi saat ini tidak memiliki `psql`, `postgres`, `pg_ctl`, atau `docker`.
- Karena itu SQL belum dapat diuji sintaks/behavior di PostgreSQL disposable. Tidak boleh menyebut draft ini sudah lulus uji runtime.
- Supabase production tidak disentuh. Tidak ada migration, DDL, atau perubahan data yang dijalankan.

Lanjutan wajib:
- Siapkan/akses PostgreSQL disposable tanpa biaya dan tanpa menyalin data produksi.
- Jalankan matriks `docs/sql/kantong-kas-test-matrix.md`.
- Audit kembali seluruh fungsi SECURITY DEFINER, grants, owner, search_path, RLS, dan kompatibilitas view sebelum migration final.
