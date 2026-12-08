# Rancangan Implementasi Empat Kantong Kas

Status: rancangan teknis, belum diterapkan ke database atau UI produksi.
Target branch: `feature/kantong-kas`.

## Tujuan dan batasan

Membagi saldo kas RT menjadi empat kantong yang independen, sambil mempertahankan riwayat transaksi, kategori yang sudah ada, sinkronisasi pembayaran iuran, RLS, dan seluruh aturan bisnis yang berjalan.

Kantong:
1. Kas Iuran Warga
2. Kas Iuran Warung
3. Kas Operasional
4. Kas Sosial

Total saldo = jumlah saldo keempat kantong. Saldo tiap kantong = saldo awal + pemasukan - pengeluaran + transfer masuk - transfer keluar.

Transfer bukan pemasukan atau pengeluaran dan tidak mengubah total saldo gabungan.

## Temuan skema aktual

- `transaksi_kas` memiliki `id`, `kategori_id`, `jenis_transaksi`, `tanggal_transaksi`, `nominal`, `metode_pembayaran`, `keterangan`, `pembayaran_iuran_id`, `pembayaran_iuran_batch_id`, `status_transaksi`, `created_by`, `created_at`.
- Belum ada kolom kantong kas.
- Pembayaran tunggal dan batch membuat transaksi kas melalui trigger AFTER INSERT.
- Pembatalan pembayaran tunggal dan batch membatalkan transaksi kas terkait melalui trigger AFTER UPDATE.
- RPC manual `private.catat_transaksi_kas` memvalidasi staf, nominal, tanggal mulai operasional 2027-01-01, kategori aktif dan cocok dengan jenis transaksi, serta melarang pencatatan manual kategori `PEMASUKAN-IURAN`.
- Tabel `transaksi_kas` saat ini memiliki kebijakan SELECT untuk staf; penulisan dilakukan melalui fungsi SECURITY DEFINER.
- View saldo, bulanan, tahunan, kategori, dan buku kas masih menggabungkan seluruh transaksi.
- Kategori yang ada tidak boleh dihapus, diganti nama, atau diubah.

## Temuan pemeriksaan lanjutan (8 Desember 2026)

- Definisi kedua trigger pembayaran sudah diperiksa: pembayaran satuan dan batch memasukkan satu baris pemasukan ke `transaksi_kas`, masing-masing dengan foreign key pembayaran yang sesuai. Keduanya harus ditambah pengisian kantong `IURAN_WARGA`.
- Trigger pembatalan satuan dan batch hanya mengubah status transaksi kas terkait menjadi `dibatalkan`. Perilaku ini wajib dipertahankan.
- RPC pembayaran tunggal tidak menerima tanggal manual; trigger mengambil tanggal dari `tanggal_bayar` dan mengubahnya ke tanggal Asia/Jakarta sebelum membuat transaksi kas.
- RPC batch dengan parameter tanggal memvalidasi tanggal minimal 2027-01-01. Overload batch tanpa parameter tanggal memakai default waktu database pada kolom `tanggal_bayar`; tanggal akhirnya tetap melewati trigger sinkronisasi dan constraint tabel transaksi kas.
- Karena constraint `transaksi_kas_tanggal_operasional_check` saat ini masih mengizinkan tanggal mulai 2026-12-01, seluruh jalur pembayaran otomatis masih dapat menghasilkan transaksi kas pada Desember 2026. Rancangan migrasi harus menyelaraskan constraint dan validasi tanggal pada jalur yang tepat, setelah mempertimbangkan data uji Desember 2026.
- Overload batch tanpa parameter tanggal memiliki wrapper publik; hak EXECUTE wrapper dan fungsi privat terkait harus ditinjau berdasarkan pemanggilan frontend aktual. Jangan menyimpulkan jalur dapat diakses hanya dari ACL fungsi privat secara terpisah.
- View `ringkasan_saldo_kas`, `ringkasan_bulanan_kas`, `ringkasan_tahunan_kas`, `ringkasan_kategori_kas`, dan `buku_kas` saat ini seluruhnya membaca transaksi gabungan dan belum menampilkan kantong.
- ACL fungsi yang diperiksa menunjukkan RPC publik dapat dieksekusi authenticated. Fungsi privat tertentu juga memiliki EXECUTE authenticated; migrasi harus meninjau dan membatasi hak EXECUTE yang tidak diperlukan, bukan sekadar menambah fungsi baru.
- Constraint transaksi saat ini menjaga nominal positif, tipe transaksi valid, relasi kategori/pembayaran, serta status tercatat/dibatalkan. Semua constraint tersebut harus tetap terjaga.
- Pemeriksaan trigger menunjukkan belum ada trigger audit pada tabel pembayaran dan transaksi kas. Tabel `audit_logs` memiliki kolom `user_id`, `aktivitas`, `nama_tabel`, `data_id`, `keterangan`, dan `created_at`. Karena itu, pencatatan audit pembatalan harus dibuat eksplisit di jalur pembatalan; jangan menganggapnya sudah otomatis tercatat.
- Tidak ada perubahan database yang dilakukan selama pemeriksaan ini; seluruh query hanya membaca metadata dan definisi fungsi.

 
### Audit integrasi frontend dan akses RPC (8 Desember 2026)

- `src/App.tsx` memuat transaksi langsung dari `transaksi_kas` dan menghitung saldo, pemasukan, pengeluaran, serta laporan di sisi frontend dari seluruh transaksi berstatus `tercatat`.
- Form Buku Kas saat ini belum memiliki pilihan kantong dan memanggil RPC `catat_transaksi_kas` dengan parameter kategori, jenis, nominal, tanggal, metode, dan keterangan saja. Integrasi kantong harus menambah pilihan kantong dan memanggil wrapper RPC versi baru yang mewajibkan kantong.
- Pembayaran dari frontend menggunakan overload empat parameter `catat_pembayaran_iuran_batch(jsonb,text,text,date)`, termasuk tanggal eksplisit. Hak EXECUTE untuk role `authenticated` telah terverifikasi. Overload tiga parameter tidak dipakai oleh alur pembayaran frontend yang diperiksa dan saat ini tidak dapat dieksekusi oleh `authenticated`; jangan membuka grant overload tersebut tanpa kebutuhan nyata.
- Form pembayaran di frontend mengizinkan tanggal mulai 1 Desember 2026, tetapi overload batch empat parameter menolak tanggal sebelum 1 Januari 2027. Ini mismatch validasi UI/server yang harus dibereskan secara terencana, dengan tetap memperhitungkan data uji Desember 2026 dan batas operasional 2027.
- Ringkasan Buku Kas dan laporan saat ini dihitung dari array transaksi gabungan di `src/App.tsx`, bukan membaca view saldo per kantong. Implementasi UI harus memuat saldo per kantong dan transfer, serta menjaga laporan gabungan tetap konsisten.
- Pemeriksaan `src/App.tsx` tidak menemukan kontrol pembatalan pembayaran. Trigger pembatalan ada di database, tetapi jalur tindakan pembatalan belum terlihat di UI utama yang diperiksa. Jika fitur pembatalan akan ditambahkan, perlu dibuat alur konfirmasi alasan dan RPC khusus, bukan mengubah status pembayaran langsung dari browser.
- View `buku_kas` dan ringkasan saldo/bulanan/tahunan/kategori semuanya sudah menggunakan `security_invoker=true`. View baru harus mempertahankan pola ini.
- Draft schema foundation telah dibuat di `docs/sql/kantong-kas-schema-foundation-draft.sql`. Isinya hanya rancangan tabel master kantong, FK nullable, tabel transfer, RLS baca staf, dan view saldo per kantong. File bukan migration produksi dan belum siap dijalankan karena RPC, trigger, audit, lock saldo, serta integrasi UI belum selesai.

## Desain data yang diusulkan

### 1. `kantong_kas`

Kolom konseptual:
- `id` bigint identity primary key
- `kode_kantong` text unique, stabil
- `nama_kantong` text
- `aktif` boolean
- `urutan` integer
- `created_at` timestamptz

Empat baris awal dibuat lewat migration dengan kode tetap:
- `IURAN_WARGA`
- `IURAN_WARUNG`
- `OPERASIONAL`
- `SOSIAL`

Nama dan kode ini bukan kategori transaksi. Kategori kas yang sudah ada tetap terpisah.

### 2. Relasi transaksi

Tambahkan `kantong_kas_id` pada `transaksi_kas` sebagai FK ke `kantong_kas.id`.

Untuk menjaga sejarah:
- Jangan menebak kantong untuk transaksi lama.
- Transaksi lama yang belum dapat dipastikan tetap tidak terpetakan dan ditampilkan sebagai transaksi historis belum dialokasikan.
- Semua transaksi baru wajib memiliki kantong melalui RPC yang tervalidasi.
- Sebelum kolom diwajibkan secara global, lakukan rekonsiliasi transaksi historis bersama pengurus. Jangan mengisi saldo kantong berdasarkan asumsi.

Pembayaran tunggal dan batch selalu dipetakan otomatis ke `IURAN_WARGA`.

### 3. Transfer antar-kantong

Buat tabel `transfer_kas` terpisah, bukan kategori baru dan bukan pemasukan/pengeluaran:
- `id`
- `kantong_asal_id`
- `kantong_tujuan_id`
- `tanggal_transfer`
- `nominal`
- `keterangan`
- `status_transfer`
- `created_by`
- `created_at`

Aturan:
- Kantong asal dan tujuan harus berbeda.
- Nominal harus lebih dari nol.
- Saldo sumber harus cukup.
- Hanya staf yang berwenang dapat membuat transfer.
- Transfer harus dicatat melalui satu RPC atomik.
- Kunci baris kantong dalam urutan ID yang konsisten untuk menghindari deadlock; seluruh jalur transaksi yang mengubah saldo harus memakai mekanisme penguncian yang sama.
- Saldo sumber dan tujuan dihitung dari transaksi kas tercatat dan transfer yang sah.
- Transfer tidak masuk agregat pemasukan/pengeluaran.

### Kebijakan pembatalan pembayaran — diputuskan

Pengurus memilih **opsi B: pembatalan tetap diperbolehkan walaupun saldo Kas Iuran Warga menjadi negatif**.

Ketentuan implementasi:
- Pembatalan pembayaran tunggal maupun batch tetap diproses.
- Transaksi pemasukan iuran terkait diubah menjadi `dibatalkan` seperti perilaku yang berjalan saat ini; jejak transaksi tidak dihapus.
- Jika dana pembayaran sudah digunakan, saldo Kas Iuran Warga boleh menjadi negatif. Sistem tidak boleh menolak pembatalan hanya karena saldo tidak mencukupi.
- Saldo negatif harus terlihat jelas pada ringkasan kantong dan laporan agar menjadi informasi kekurangan dana yang perlu ditindaklanjuti.
- Setiap pembatalan wajib menghasilkan catatan audit yang dapat ditelusuri: pengguna, waktu, tabel/ID pembayaran, nominal yang dibatalkan, alasan/keterangan pembatalan, dan dampak saldo kantong jika dapat dihitung.
- Karena saat pemeriksaan belum ditemukan trigger audit pada tabel pembayaran/transaksi, migration harus menambahkan pencatatan audit eksplisit di jalur pembatalan atau mekanisme audit setara. Jangan mengklaim audit sudah berjalan sebelum diuji.
- Koreksi saldo dilakukan melalui transaksi kas yang sah dan tercatat, bukan dengan mengubah atau menghapus riwayat pembatalan.

## Perubahan fungsi dan trigger

1. Perbarui `private.catat_transaksi_kas` agar menerima kantong, memvalidasi kantong aktif, dan mengunci kantong sebelum memvalidasi saldo untuk pengeluaran.
2. Perbarui trigger pembayaran tunggal dan batch agar menyetel `kantong_kas_id` ke Kas Iuran Warga secara otomatis.
3. Perbarui alur pembatalan agar transaksi kas terkait dibatalkan seperti sekarang; pembatalan boleh menghasilkan saldo kantong negatif, tidak boleh menghapus jejak, dan wajib menulis audit log dengan identitas pembayaran serta alasan pembatalan.
4. Buat RPC transfer atomik dengan validasi saldo dan otorisasi.
5. Pastikan tidak ada jalur insert lain yang dapat membuat transaksi baru tanpa kantong atau melewati pemeriksaan saldo.
6. Pertahankan larangan input manual untuk kategori iuran.
7. Terapkan batas tanggal operasional 2027-01-01 secara konsisten pada RPC transaksi manual, jalur pembayaran tunggal dan batch, trigger sinkronisasi, serta constraint transaksi kas.
8. Tinjau EXECUTE grants fungsi SECURITY DEFINER agar klien hanya dapat memanggil wrapper publik yang memang diperlukan.

## View dan laporan

- Pertahankan view lama bila memungkinkan sebagai ringkasan gabungan kompatibel.
- Tambahkan view saldo per kantong yang menghitung saldo awal, pemasukan, pengeluaran, transfer masuk, transfer keluar, dan saldo akhir.
- Perbarui buku kas agar menampilkan nama kantong.
- Tambahkan ringkasan bulanan/tahunan per kantong tanpa menggandakan transfer sebagai pendapatan.
- Total gabungan harus sama dengan jumlah saldo empat kantong; transfer internal tidak boleh mengubah total.

## RLS dan keamanan

- Aktifkan RLS pada tabel baru.
- SELECT dibatasi untuk staf sesuai pola kebijakan kas yang ada.
- INSERT/UPDATE langsung dari klien tidak diberikan; mutasi dilakukan lewat RPC SECURITY DEFINER dengan `search_path` aman dan validasi `auth.uid()` serta `private.is_staff()`.
- Jangan memakai Service Role Key di frontend.
- Fungsi SECURITY DEFINER harus mereferensikan objek dengan schema-qualified names.
- Jangan menurunkan atau menonaktifkan RLS yang sudah ada.

## Rencana UI

Halaman Buku Kas:
- Kartu saldo gabungan.
- Empat kartu kantong yang masing-masing menampilkan saldo, pemasukan, dan pengeluaran.
- Tab/penyaring per kantong dan tampilan Semua Kantong.
- Form transaksi manual wajib memilih kantong.
- Form transfer memiliki pilihan asal, tujuan, nominal, tanggal, dan keterangan.
- Riwayat transfer terpisah dari pemasukan/pengeluaran.
- Riwayat transaksi menampilkan nama kantong.
- Ekspor laporan menyertakan kantong dan menjaga transfer tetap sebagai transfer.

## Tahapan validasi sebelum migrasi

1. Cocokkan seluruh definisi RPC, trigger, policy, constraint, dan view pada database aktif.
2. Buat migration yang idempotent dan dapat ditinjau; belum dijalankan.
3. Uji dengan database lokal/simulasi: transaksi manual, pembayaran tunggal, pembayaran batch, pembatalan saat saldo cukup, pembatalan yang membuat saldo negatif, audit log pembatalan, pengeluaran melebihi saldo, transfer, transfer bersamaan, laporan, dan RLS.
4. Cocokkan total saldo gabungan sebelum/sesudah serta pastikan transfer netral terhadap total.
5. Rekonsiliasi transaksi lama yang belum dialokasikan dengan pengurus.
6. Minta persetujuan eksplisit sebelum menjalankan migration pada Supabase produksi.
7. Jangan mengubah atau menghapus data uji/riwayat sampai ada persetujuan dan rencana backup yang jelas.

## Batas pelaksanaan saat ini

Dokumen ini hanya rancangan. Tidak ada perubahan skema Supabase, data transaksi, kategori, kode aplikasi produksi, atau deployment yang dilakukan.


## Draft RPC layer — 8 Desember 2026

File tambahan: `docs/sql/kantong-kas-rpc-layer-draft.sql`.

Rancangan ini memuat helper penguncian baris kantong aktif, kalkulasi saldo per kantong, RPC transaksi manual yang mewajibkan pilihan kantong, dan RPC transfer atomik dengan penguncian dua kantong berdasarkan urutan ID. Wrapper publik disiapkan sebagai jalur pemanggilan aplikasi.

Status: **draft untuk review, bukan migration siap pakai**. Jalur pembayaran tunggal/batch dan pembatalannya belum dimodifikasi di file tersebut. RPC baru tidak boleh diaktifkan sebelum trigger pembayaran memakai penguncian kantong yang sama; tanpa itu, pemeriksaan saldo belum aman terhadap transaksi bersamaan.

Pemeriksaan berikutnya harus menyelesaikan desain RPC pembatalan dengan alasan wajib, audit atomik, dan pengujian opsi B (saldo Kas Iuran Warga boleh negatif setelah pembatalan). Setelah itu baru dilakukan review keseluruhan migration dan integrasi frontend.


## Rancangan pembatalan dan audit — 8 Desember 2026

File tambahan: `docs/sql/kantong-kas-cancellation-rpc-draft.sql`.

Rancangan tersebut menyiapkan:
- Kolom `alasan_pembatalan` pada pembayaran satuan dan batch (nullable agar data pembatalan lama tetap kompatibel).
- RPC pembatalan khusus untuk pembayaran satuan dan batch; keduanya mewajibkan alasan dan menolak pembatalan berulang.
- Penguncian baris pembayaran lalu baris Kas Iuran Warga sebelum perubahan status.
- Trigger sinkronisasi yang tetap membatalkan transaksi kas terkait, tanpa menghapus riwayat.
- Audit log dalam transaksi database yang sama, mencakup pengguna, ID pembayaran/kwitansi, nominal, alasan, saldo sebelum/sesudah, dan dampak saldo.
- Tidak ada pemeriksaan saldo minimum pada pembatalan; saldo negatif tetap diperbolehkan sesuai keputusan opsi B.

### Pemeriksaan keamanan tambahan

- RLS aktif pada `pembayaran_iuran`, `pembayaran_iuran_batch`, `transaksi_kas`, dan `audit_logs`.
- Pembayaran satuan dan batch hanya memiliki policy SELECT untuk staf. Hak tabel `authenticated` yang terlihat juga hanya SELECT pada kedua tabel pembayaran, sehingga jalur pembatalan harus melalui RPC.
- `transaksi_kas` memiliki grant INSERT/UPDATE/DELETE untuk role `authenticated`, tetapi policy RLS yang ditemukan hanya SELECT untuk staf dan tidak ada policy mutasi. Dengan RLS aktif, grant tersebut saja tidak membuka akses tulis langsung. Tetap perlu memastikan migration tidak menambahkan policy mutasi yang tidak diperlukan.
- `audit_logs` memiliki policy INSERT khusus admin. Karena pembatalan dapat dilakukan staf yang bukan admin, RPC SECURITY DEFINER harus dimiliki role database yang dapat melewati RLS (tanpa FORCE ROW LEVEL SECURITY) agar pencatatan audit tetap atomik. Ini wajib diverifikasi pada review migration.
- Tidak ada policy UPDATE untuk tabel pembayaran. Draft tetap menggunakan RPC SECURITY DEFINER sebagai satu-satunya jalur pembatalan yang ditujukan bagi aplikasi.

Status: draft untuk review, belum diterapkan. Seluruh helper saldo dan master kantong yang dirujuk harus hadir dalam urutan migration yang benar. Pengujian konkurensi dan verifikasi owner/ACL masih wajib.


- Verifikasi tambahan: kedua fungsi trigger pembatalan yang berjalan saat ini adalah SECURITY DEFINER dan dimiliki role `postgres`; role tersebut memiliki `BYPASSRLS`. Dengan demikian trigger saat ini dapat menjalankan sinkronisasi meskipun policy audit_logs dibatasi untuk admin. Fungsi RPC baru yang menulis audit harus dipastikan memiliki ownership/atribut keamanan yang setara dan tetap memakai `search_path = ''`; jangan hanya mengandalkan GRANT EXECUTE.


## Sinkronisasi pembayaran dan penguncian saldo — 8 Desember 2026

File baru: `docs/sql/kantong-kas-payment-sync-draft.sql`.

Dua fungsi sinkronisasi pembayaran yang ada di database telah diperiksa. Keduanya sekarang membuat transaksi kas tanpa `kantong_kas_id`. Draft baru mempertahankan nama fungsi dan trigger yang ada, tetapi:
- Mengunci baris `IURAN_WARGA` sebelum mencatat pemasukan.
- Mengisi `transaksi_kas.kantong_kas_id` otomatis.
- Tetap memakai kategori `PEMASUKAN-IURAN` yang sudah ada.
- Menggunakan tanggal Jakarta seperti alur lama.
- Menetapkan owner fungsi SECURITY DEFINER ke `postgres` agar konsisten dengan jalur tepercaya saat ini.

RPC transaksi manual juga diperketat: pemasukan manual ke Kas Iuran Warga ditolak karena pemasukan kantong tersebut berasal otomatis dari pembayaran iuran. Tiga kantong manual tetap dapat menerima pemasukan. Pengeluaran tetap harus memilih kantong dan memeriksa saldo setelah mengunci baris kantong.

### Urutan review SQL

1. `kantong-kas-schema-foundation-draft.sql` — tabel master, FK nullable, transfer, RLS, dan view per kantong.
2. `kantong-kas-rpc-layer-draft.sql` — helper saldo/lock, transaksi manual, transfer.
3. `kantong-kas-payment-sync-draft.sql` — pembayaran satuan dan batch masuk otomatis ke IURAN_WARGA.
4. `kantong-kas-cancellation-rpc-draft.sql` — pembatalan dengan alasan dan audit atomik.

Keempat file masih draft terpisah, bukan satu migration final. Sebelum digabung, perlu pemeriksaan sintaks PostgreSQL, urutan ownership/GRANT, definisi constraint, dan seluruh trigger/RPC yang masih menjadi jalur tulis.

### Catatan saldo gabungan dan data lama

View saldo per kantong hanya menghitung transaksi yang sudah memiliki `kantong_kas_id`. Transaksi lama yang masih NULL sengaja tidak dipaksakan masuk ke kantong tertentu. Karena itu, total empat kantong belum boleh dianggap sebagai saldo kas historis lengkap sampai transaksi lama direkonsiliasi. Tidak ada alokasi otomatis atau perubahan data lama.

### Syarat uji konkurensi

- Pembayaran tunggal vs pengeluaran Kas Iuran Warga.
- Pembayaran batch vs transfer keluar dari Kas Iuran Warga.
- Dua pengeluaran bersamaan dari kantong yang sama.
- Dua transfer berlawanan arah.
- Pembatalan saat saldo cukup dan saat saldo menjadi negatif.
- Audit gagal harus membatalkan seluruh transaksi pembatalan (rollback).
- Pastikan transaksi transfer tidak menambah total pemasukan/pengeluaran.


## Penegasan alur pemasukan iuran warga — keputusan 8 Desember 2026

Alur iuran warga **bukan pemasukan manual Buku Kas**. Iuran tetap dikelola melalui modul Iuran & Tagihan berdasarkan periode:
1. Pengurus membuat periode dan menentukan KK penerima.
2. Sistem menerbitkan tagihan untuk periode tersebut.
3. Pengurus mencatat pembayaran yang benar-benar diterima.
4. Tagihan yang belum dibayar tetap menjadi piutang/tunggakan periode terkait; tidak membuat transaksi pemasukan kas.
5. Pembayaran sebagian hanya menambah kas sebesar nominal yang benar-benar diterima.
6. Pembayaran tercatat otomatis membuat satu transaksi pemasukan pada **Kas Iuran Warga** melalui trigger pembayaran.

Dengan demikian:
- Form pemasukan manual Buku Kas tidak menawarkan Kas Iuran Warga sebagai tujuan.
- Kas Iuran Warga menerima pemasukan hanya dari jalur pembayaran iuran periode.
- Kas Iuran Warung, Kas Operasional, dan Kas Sosial tetap dapat menerima pemasukan manual.
- Tidak boleh membuat transaksi kas hanya karena tagihan diterbitkan, periode berjalan, atau status tagihan masih belum lunas.
- Pembatalan pembayaran membatalkan transaksi kas terkait dan membuat audit; saldo negatif tetap diizinkan sesuai keputusan opsi B.

### Catatan review teknis

Helper kalkulasi saldo kantong pada RPC draft diubah dari `STABLE` menjadi `VOLATILE`, agar pembacaan saldo untuk rangkaian operasi tulis tidak menggunakan karakteristik snapshot fungsi yang lebih ketat. Seluruh pemanggil tetap wajib mengunci baris kantong terlebih dahulu.


## Konsolidasi rancangan SQL — 8 Desember 2026

File review gabungan dibuat: `docs/sql/kantong-kas-consolidated-review-draft.sql`.

File tersebut menyusun empat draft dalam urutan dependensi: schema foundation, RPC transaksi/transfer, sinkronisasi pembayaran, lalu pembatalan/audit. File gabungan diberi label **NOT APPLY-READY** dan berisi checklist review sebelum migration dapat dipertimbangkan.

### Pengaman cutover frontend

Migration tidak boleh diterapkan ketika frontend masih memakai RPC lama `catat_transaksi_kas` enam parameter, karena jalur lama belum meminta kantong dan dapat membuat transaksi tanpa alokasi kantong. RPC lama hanya boleh dinonaktifkan/dicabut setelah frontend berpindah ke RPC pocket-aware, diuji di preview, dan cutover disetujui.

### Temuan yang masih terbuka

- Perlu uji sintaks dan perilaku di database disposable; belum ada hasil uji eksekusi SQL.
- Perlu menguji urutan lock untuk pembayaran, pengeluaran, transfer, dan pembatalan secara bersamaan.
- UI tanggal pembayaran saat ini mengizinkan tanggal mulai 1 Desember 2026, sedangkan RPC batch empat parameter menolak tanggal sebelum 1 Januari 2027. Aturan tanggal ini harus diputuskan sebelum cutover tanpa menghapus data uji Desember.
- View ringkasan gabungan lama belum diganti; kompatibilitas laporan perlu diuji.
- Transaksi lama tanpa kantong tetap perlu rekonsiliasi manual sebelum total empat kantong dapat dibandingkan dengan saldo historis.

Tidak ada SQL yang dijalankan. Tidak ada perubahan Supabase, data, kategori, branch main, merge, atau deployment.


## Hasil audit statis lanjutan — 8 Desember 2026

Audit statis atas empat draft dan metadata live database telah selesai. Trigger pembayaran yang dirujuk draft cocok dengan trigger yang aktif. Pemeriksaan read-only juga menemukan nol referensi pembayaran kas duplikat, nol pembayaran tercatat tanpa transaksi kas, dan nol batch tercatat tanpa transaksi kas. Untuk memperkuat idempotensi, draft schema kini menambahkan unique partial indexes pada referensi pembayaran satuan dan batch. Draft transfer juga menulis audit log secara atomik.

Laporan audit: `docs/sql/kantong-kas-final-static-review.md`.

### Status tahapan
- [x] Aturan dan desain empat kantong disepakati.
- [x] Empat draft SQL disusun dan dikonsolidasikan.
- [x] Audit statis definisi fungsi dan trigger live selesai.
- [ ] Perbaiki urutan lock tagihan pada RPC pembayaran batch (urut ID menaik).
- [ ] Putuskan batas tanggal konsisten antara UI Desember 2026 dan server Januari 2027.
- [ ] Uji sintaks dan transaksi pada PostgreSQL disposable.
- [ ] Uji konkurensi, rollback, RLS, dan audit.
- [ ] Integrasi frontend dan QA preview.
- [ ] Persetujuan eksplisit sebelum migration Supabase produksi.

**Kesimpulan:** audit statis selesai, tetapi rancangan belum apply-ready. Tidak ada SQL yang dijalankan ke Supabase, tidak ada perubahan data/schema produksi, tidak ada perubahan branch main, merge, atau deployment.


## Tindak lanjut: urutan lock pembayaran batch — 8 Desember 2026

Draft tambahan `docs/sql/kantong-kas-payment-batch-lock-order-draft.sql` dibuat untuk kedua overload private RPC pembayaran batch. Semua baris tagihan dikunci berdasarkan ID menaik sebelum validasi item, sehingga urutan JSON yang berbeda tidak membuat transaksi saling mengunci tagihan dalam urutan terbalik. Draft konsolidasi juga diperbarui.

Status:
- [x] Rancangan perbaikan deterministic lock ditulis untuk dua overload.
- [ ] Uji sintaks dan deadlock di database disposable.
- [ ] Putuskan kebijakan tanggal Desember 2026 vs Januari 2027.
- [ ] Lanjutkan integrasi frontend setelah keputusan tanggal dan uji SQL lulus.

Belum ada SQL yang dijalankan pada Supabase. Tidak ada perubahan schema/data produksi, branch main, merge, atau deployment.


## Keputusan batas tanggal dikonfirmasi — 8 Desember 2026

Pengguna mengonfirmasi:
- **1–31 Desember 2026 hanya untuk data uji coba.**
- **Data operasional/keuangan yang benar-benar berlaku dimulai 1 Januari 2027.**

Penyesuaian draft:
- Validasi tanggal pada RPC transaksi kas manual dan transfer diselaraskan agar dapat menerima tanggal uji mulai 1 Desember 2026.
- Validasi tanggal pada RPC pembayaran batch empat parameter diselaraskan ke 1 Desember 2026 agar pengujian Desember tidak ditolak server.
- Jalur pembayaran satuan tetap menggunakan tanggal pembayaran saat ini dan harus diverifikasi terhadap constraint transaksi kas.
- Konsolidasi SQL diperbarui dengan kebijakan tanggal ini.

Catatan penting: Desember tetap berstatus data uji berdasarkan kebijakan operasional, bukan karena tanggal otomatis menjamin data tersebut tidak masuk laporan. Integrasi frontend dan laporan wajib memberi penanda/perlakuan khusus untuk transaksi bertanggal Desember 2026 agar tidak tercampur dengan laporan operasional mulai Januari 2027. Tidak boleh menghapus data uji secara otomatis tanpa persetujuan.

### Status keputusan tanggal
- [x] Batas tanggal disepakati.
- [x] Draft validasi RPC diperbarui.
- [ ] Implementasikan penanda/penyaringan data uji pada frontend dan laporan.
- [ ] Uji SQL pada database disposable.
- [ ] Uji alur pembayaran satuan/batch, transfer, pengeluaran, dan pembatalan.
- [ ] QA preview dan persetujuan sebelum migration produksi.


## Keputusan tampilan data uji — 8 Desember 2026
- Penanda DATA UJI tidak ditampilkan pada kartu/ringkasan Dashboard.
- Penanda `DATA UJI – Desember 2026` ditampilkan pada keterangan/detail transaksi yang bersangkutan saja.
- Tampilan utama Dashboard dipertahankan tanpa banner atau label tambahan.
- Detail transaksi tetap perlu dapat dikenali saat pengguna membuka catatan transaksi; jangan mengubah nominal atau logika perhitungan hanya untuk menambahkan penanda.


## Keputusan saldo awal dikonfirmasi — 8 Desember 2026

Pengguna menyetujui saldo awal seluruh empat kantong dimulai dari **Rp0**:
- Kas Iuran Warga: Rp0
- Kas Iuran Warung: Rp0
- Kas Operasional: Rp0
- Kas Sosial: Rp0

Tidak ada saldo awal yang diimpor atau diperkirakan. Saldo bertambah hanya dari transaksi sah yang tercatat setelah sistem kantong kas diaktifkan. Transaksi historis yang belum dipetakan tetap berstatus belum teralokasi sampai ada rekonsiliasi; tidak boleh otomatis dimasukkan ke salah satu kantong.

## Tahap kerja berikutnya

1. Selesaikan audit statis seluruh SQL draft: sintaks, urutan lock, validasi JSON, ACL, RLS, audit, dan kompatibilitas trigger.
2. Siapkan skenario pengujian terisolasi untuk pembayaran tunggal/batch, pembayaran bersamaan, pengeluaran, transfer, pembatalan, saldo negatif, serta transaksi historis yang belum teralokasi.
3. Implementasikan frontend hanya di branch `feature/kantong-kas`, tanpa mengubah schema/logic produksi.
4. Jalankan build dan pemeriksaan kode, lalu uji preview mobile dan desktop.
5. Ajukan rencana migration produksi terpisah untuk persetujuan eksplisit.

Batasan: tidak menggunakan Supabase production sebagai lingkungan uji. Tidak membuat Supabase branch berbayar. Tidak mengubah main, merge, atau deploy tanpa persetujuan.


## Hasil audit statis lanjutan — 8 Desember 2026
- Constraint tanggal transfer diselaraskan dengan masa uji Desember 2026.
- Validasi JSON dua overload pembayaran batch diperkuat sebelum casting dan row lock.
- Matriks regresi 26 skenario dibuat di `docs/sql/kantong-kas-test-matrix.md`.
- Runtime test belum bisa dijalankan karena lingkungan saat ini tidak memiliki PostgreSQL/psql/Docker. Langkah berikutnya adalah menyediakan lingkungan PostgreSQL disposable gratis tanpa data produksi, kemudian menjalankan seluruh matriks.


## Audit integrasi frontend saat ini — 8 Desember 2026

Pemeriksaan `src/App.tsx` dan `src/types/index.ts` menunjukkan:
- Tipe `Cash` belum memiliki `kantong_kas_id` atau `nama_kantong`.
- `loadData()` membaca `transaksi_kas` langsung dan belum memuat master kantong, ringkasan per kantong, atau riwayat transfer.
- Form Buku Kas belum meminta pilihan kantong.
- `recordCash()` masih memanggil RPC lama `catat_transaksi_kas` enam parameter.
- Kartu Saldo Akhir/Pemasukan/Pengeluaran dan laporan masih dihitung dari seluruh transaksi yang dimuat frontend.
- Detail transaksi kas saat ini menampilkan kategori, tanggal, metode, jenis, dan keterangan. Ini lokasi yang tepat untuk menampilkan penanda `DATA UJI – Desember 2026` berdasarkan tanggal tanpa mengubah isi data transaksi.
- Dashboard memiliki ringkasan keuangan sendiri; jangan menambahkan badge/banner DATA UJI ke kartu Dashboard.

Rencana integrasi frontend setelah backend tervalidasi:
1. Tambahkan tipe `CashPocket`, `CashTransfer`, dan properti kantong pada `Cash`.
2. Muat `kantong_kas`, `ringkasan_kas_per_kantong`, serta transfer melalui query yang sesuai RLS.
3. Tampilkan empat kartu saldo di halaman Buku Kas; total saldo dihitung dari empat saldo kantong.
4. Tambahkan pilihan kantong pada form transaksi manual. Sembunyikan/larang pemasukan manual untuk Kas Iuran Warga.
5. Tambahkan alur transfer antar-kantong dan riwayat transfer yang terpisah dari pemasukan/pengeluaran.
6. Tambahkan filter kantong di Buku Kas dan kolom/label kantong pada daftar serta detail transaksi.
7. Pada detail transaksi bertanggal 1–31 Desember 2026, tampilkan penanda DATA UJI; jangan menulis ulang keterangan asli di database.
8. Pertahankan Dashboard tanpa label data uji dan jangan mengubah modul lain.
9. Ubah laporan agar menyediakan rekap per kantong dan total gabungan yang tidak menghitung transfer sebagai pemasukan/pengeluaran.
10. Jangan mengganti pemanggilan RPC lama atau menghapus kompatibilitas sebelum backend baru aktif dan seluruh tes lulus.
