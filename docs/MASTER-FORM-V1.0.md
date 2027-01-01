# MASTER FORM V1.0 — PORTAL DIGITAL RT 02 RW 03

> **STATUS: NONAKTIF SEMENTARA — ARSIP / REFERENSI HISTORIS SAJA**
>
> Mulai 1 Januari 2027, dokumen ini **tidak berlaku sebagai acuan desain maupun implementasi** untuk pekerjaan baru atau audit halaman. Jangan menerapkan, menyalin, atau menjadikan ketentuan di bawah sebagai standar aktif sampai pengguna menyatakan Master Form V1.0 diaktifkan kembali. Isi dokumen dipertahankan utuh sebagai arsip riwayat; penonaktifan ini tidak mengubah kode, komponen, maupun tampilan aplikasi.

- **Status:** Nonaktif sementara; disimpan sebagai dokumentasi historis berdasarkan implementasi Form Pembayaran yang telah disetujui.
- **Versi:** 1.0
- **Tanggal dokumentasi:** 27 Desember 2026
- **Referensi implementasi:** branch `main` pada saat audit dokumentasi.
- **Status perubahan UI/kode:** Tidak ada perubahan pada implementasi Form Pembayaran dalam pekerjaan dokumentasi ini.

> Dokumen ini mencatat implementasi yang ditemukan pada kode. Nilai deklarasi CSS tidak otomatis berarti nilai computed browser; apabila terdapat beberapa deklarasi atau override, dokumen menandainya sebagai konflik/variasi yang perlu diverifikasi, bukan memilih satu angka seolah-olah sudah pasti.

## A. Identitas Master Form

### A.1 Nama dan tujuan

**MASTER FORM V1.0 — PORTAL DIGITAL RT 02 RW 03** sebelumnya digunakan sebagai acuan desain dan implementasi untuk membangun, mengaudit, serta menyelaraskan halaman formulir di Portal Digital RT 02 RW 03. Saat ini dokumen berstatus nonaktif sementara dan hanya disimpan sebagai arsip historis.

Tujuan:
- Menjaga konsistensi tipografi, warna, dimensi, spacing, dan perilaku visual komponen form.
- Menjadikan Form Pembayaran yang telah disetujui sebagai referensi implementasi nyata.
- Mengurangi variasi yang tidak disengaja tanpa memaksakan semua halaman memiliki susunan yang sama.

### A.2 Ruang lingkup

Acuan utama dokumen ini adalah Form Pembayaran, meliputi:
- Panel dan header form.
- Bagian Informasi Pembayaran dan Detail Pembayaran.
- Pemilih keluarga dan ringkasan tagihan.
- Daftar tagihan dan input nominal per tagihan.
- Kartu total, tanggal, metode pembayaran, keterangan, dan tombol aksi.
- Modal/bottom sheet Daftar Keluarga sebagai komponen pendukung alur form.

Dokumen ini tidak mengubah aturan transaksi, validasi bisnis, database, Supabase, RLS, RPC, maupun alur pembayaran.

### A.3 Hubungan dengan Design System Terpusat

Token global berada di `src/styles/design-tokens.css`. Fondasi form bersama berada di `src/styles/form-system.css`. Form Pembayaran menggunakan komposisi dan styling khusus yang terutama berada di `src/styles/payment-layout.css`, dengan penyelarasan lanjutan di:
- `src/styles/payment-details-stage5.css`
- `src/styles/payment-form-stage6.css`

**Catatan implementasi:** elemen `.payment-form` saat ini tidak memakai class `.portal-form-system`. Karena itu, token di `form-system.css` tidak boleh diasumsikan otomatis berlaku pada seluruh kontrol Form Pembayaran. Beberapa aturan lokal merujuk token form bersama, tetapi komposisi dan sejumlah dimensinya tetap ditentukan oleh CSS pembayaran.

## B. Struktur dan Layout

### B.1 Struktur header

Implementasi menggunakan:
- Container `.payment-entry-panel`.
- Header `.payment-entry-heading`.
- Grup ikon dan teks `.payment-entry-title`.
- Judul `Form Pembayaran Iuran` dan subjudul `Catat pembayaran iuran warga`.
- Tombol reset/tutup pilihan keluarga `.payment-entry-reset`.

Deklarasi yang ditemukan:
- Header menggunakan latar gradasi biru `#1684ED → #0753B7 → #123B86`.
- Padding header pada aturan mobile yang ditemukan: `13px 15px`.
- Ikon header: kotak `40 × 40px`, ikon di dalamnya `22 × 22px`.
- Tombol reset: `36 × 36px`, ikon `20 × 20px`.
- Judul: `16px / 800 / line-height 1.2`.
- Subjudul: `11px / 500 / line-height 1.3`.

### B.2 Susunan bagian form

Form disusun vertikal dan menggunakan dua bagian utama:
1. **Informasi Pembayaran**
   - Pilih Keluarga.
   - Ringkasan Tagihan (muncul setelah keluarga/tagihan dipilih).
   - Daftar Tagihan dan nominal bayar (muncul pada kondisi keluarga dipilih).
   - Total Dibayarkan.
   - Total Tagihan.
   - Teks bantuan tentang nominal dan satu kwitansi untuk satu KK.
2. **Detail Pembayaran**
   - Tanggal Pembayaran.
   - Metode Pembayaran.
   - Keterangan (opsional).

Tombol **Lanjutkan ke Konfirmasi** ditempatkan setelah kedua bagian, pada area `.payment-form-actions`.

### B.3 Container dan kartu

- Panel utama: `.payment-entry-panel`.
- Pada aturan mobile yang ditemukan, panel menggunakan border `1px solid #DCE7F4`, radius `19px`, dan padding yang bervariasi menurut blok media query.
- Header membentang selebar panel dengan margin horizontal negatif yang mengikuti padding panel.
- Form memiliki latar putih dan disusun satu kolom pada mobile.
- Ringkasan otomatis, item tagihan, kartu total, dan pemilih keluarga merupakan komponen bersarang dengan styling lokal masing-masing.

### B.4 Susunan kolom

- Form utama menjadi satu kolom pada mobile.
- Metode pembayaran ditampilkan dua kolom untuk pilihan Tunai dan QRIS.
- Item tagihan yang dipilih menggunakan susunan detail tagihan dan input nominal.
- Modal keluarga menggunakan baris daftar dengan identitas keluarga, informasi tagihan/status, nominal sisa, dan indikator pilihan.

## C. Standar Tipografi

### C.1 Font family

Token global:
`--portal-font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.

Font diterapkan pada `html`, `body`, dan `#root` melalui `src/styles/typography.css`. Kontrol form mewarisi font melalui aturan global dan styling lokal.

### C.2 Skala tipografi global

| Token | Nilai aktual |
|---|---:|
| `--portal-font-page-title` | 20px |
| `--portal-font-form-title` | 18px |
| `--portal-font-panel-title` | 16px |
| `--portal-font-form-section-title` | 14px |
| `--portal-font-panel-subtitle` | 12px |
| `--portal-font-section-title` | 16px |
| `--portal-font-body` | 13px |
| `--portal-font-caption` | 11px |
| `--portal-font-micro` | 10px |

### C.3 Weight dan line-height global

| Token | Nilai aktual |
|---|---:|
| `--portal-weight-medium` | 500 |
| `--portal-weight-bold` | 700 |
| `--portal-weight-heading` | 750 |
| `--portal-weight-heavy` | 800 |
| `--portal-line-height-heading` | 1.25 |
| `--portal-line-height-title` | 1.3 |
| `--portal-line-height-body` | 1.5 |
| `--portal-line-height-caption` | 1.4 |

### C.4 Tipografi lokal Form Pembayaran

| Elemen | Deklarasi yang ditemukan |
|---|---|
| Judul header | 16px, weight 800, line-height 1.2 |
| Subjudul header | 11px, weight 500, line-height 1.3 |
| Judul bagian | Mengacu token section title 16px, weight heading 750, line-height heading 1.25; terdapat deklarasi lokal lama 15px/800 |
| Label field pada penyelarasan tahap 5 | 13px, weight 700, line-height 1.5 |
| Label field pada aturan mobile tahap 6 | min-height 18px, line-height 1.3 |
| Tombol aksi utama | 14px pada aturan mobile yang lebih baru |
| Teks bantuan | Memiliki beberapa deklarasi lokal 9–10px; nilai akhir perlu dipastikan dari cascade/browser |

**Catatan variasi:** `form-system.css` mendefinisikan label bersama 12px/650, sedangkan styling pembayaran memiliki deklarasi lokal 13px/700 dan aturan lama 12px/650. Form Pembayaran tidak memakai `.portal-form-system`, sehingga nilai 12px/650 bukan standar final otomatis untuk form ini.

## D. Standar Dimensi

### D.1 Dimensi yang tercatat pada implementasi

| Komponen | Nilai deklarasi yang ditemukan | Catatan |
|---|---:|---|
| Label field | min-height 18px | Didefinisikan pada tahap 6 |
| Jarak label–kontrol | 5px | Tahap 6; aturan bagian Informasi/Detail yang lebih lama memuat 6px |
| Input/select standar pembayaran | 44px | Token lokal tahap 6; terdapat override mobile lain 46px dan 42px |
| Pemilih keluarga | auto-height, min-height 46px pada aturan lanjutan | Ada deklarasi lama 42/48px dan override mobile; bukan input biasa |
| Pilihan metode pembayaran | 44px | Tahap 6; aturan mobile lama/antara memuat 42, 46, dan 47px |
| Tombol utama | 48px | Tahap 6 dan aturan mobile lanjutan |
| Tombol reset header | 36 × 36px | Styling lokal |
| Ikon tombol reset | 20 × 20px | Styling lokal |
| Ikon header | 22 × 22px | Mengacu token ikon heading |
| Kotak ikon header | 40 × 40px | Aturan header yang lebih baru |
| Ikon judul bagian | 22 × 22px | Mengacu `--portal-icon-heading` |
| Radius panel mobile | 19px | Aturan panel mobile yang ditemukan |
| Border panel mobile | 1px | Warna `#DCE7F4` |
| Radius tombol utama | 11–12px | Terdapat variasi deklarasi lokal |

### D.2 Token dimensi global

| Token | Nilai aktual |
|---|---:|
| `--portal-control-height-compact` | 42px |
| `--portal-radius-action` | 10px |
| `--portal-radius-control` | 10px |
| `--portal-radius-content` | 16px |
| `--portal-radius-content-mobile` | 15px |
| `--portal-border-content` | `#DBE3EF` |
| `--portal-border-control` | `#CBD5E1` |
| `--portal-icon-heading` | 22px |
| `--portal-icon-action` | 16px |
| `--portal-icon-stroke` | 1.9 |

### D.3 Token form bersama

`form-system.css` mendefinisikan:
- Control height 42px.
- Control radius 10px.
- Horizontal padding 11px.
- Control font 15px.
- Label/control gap 5px.
- Grid gap 12px.
- Mobile form padding 14px; desktop form padding 16px.

Nilai ini adalah baseline sistem form bersama. Jangan menyamakannya secara otomatis dengan nilai lokal Form Pembayaran.

## E. Standar Warna

### E.1 Token global

| Fungsi | Token | Nilai |
|---|---|---|
| Navy | `--portal-navy` | `#172554` |
| Primary blue | `--portal-blue` | `#2563EB` |
| Income | `--portal-income` | `#16A34A` |
| Expense | `--portal-expense` | `#DC2626` |
| Warning | `--portal-warning` | `#D97706` |
| Background halaman | `--portal-surface-page` | `#E3F1FD` |
| Surface kartu | `--portal-surface-card` | `#FFFFFF` |
| Teks utama | `--portal-text` | `#0F172A` |
| Teks muted | `--portal-muted` | `#64748B` |
| Ikon heading | `--portal-icon-heading-color` | `#0875DF` |

### E.2 Warna lokal Form Pembayaran

| Elemen/fungsi | Nilai yang ditemukan |
|---|---|
| Header gradient | `#1684ED`, `#0753B7`, `#123B86` |
| Judul header | `#FFFFFF` |
| Subjudul header | `#E6F2FF` |
| Judul bagian | `#25446E` |
| Ikon bagian | `#0875DF` atau `#3478E5` pada aturan lokal |
| Border pemisah bagian | `#E2EAF5` |
| Background pemilih keluarga | `#FBFDFF` pada aturan lokal |
| Border kontrol keluarga | `#CBD9E9` pada aturan lokal |
| Kartu Total Tagihan | `#EDF5FF` pada aturan mobile yang ditemukan |
| Angka Total Tagihan | `#174A99` |
| Pilihan metode aktif | Background `#EFF8FF`, border `#2994ED` |
| Tombol aksi | Gradient header, teks putih |
| Total Dibayarkan | Background nominal `#1769D2`, teks `#FFFFFF` |
| Keluarga terpilih di picker | Background `#E5F0FF` pada aturan warna picker |
| Status belum lunas | Background `#FFF4DF`, teks `#A56800` |
| Status terlambat | Background `#FFF0F0`, teks `#C43B45` |

### E.3 Hover, focus, disabled, selected

Yang dapat dipastikan dari deklarasi:
- Focus-within pada kontrol di form system bersama: border `#78A8ED` dan shadow `0 0 0 3px rgba(59,130,246,.11)`.
- Focus pada tombol reset header: outline putih 2px dengan offset 2px.
- Pilihan metode aktif menggunakan class `.active` dengan border/background khusus.
- Baris keluarga terpilih menggunakan class `.is-selected`.
- Tombol konfirmasi picker disabled memiliki warna abu-biru yang lebih redup dan cursor `not-allowed`.

Tidak semua state hover/focus/disabled untuk seluruh kontrol Form Pembayaran memiliki deklarasi khusus yang dapat dipastikan dari audit ini. State yang tidak ditemukan tidak ditetapkan sebagai standar baru.

## F. Standar Spacing

### F.1 Token spacing global

| Token | Nilai aktual |
|---|---:|
| `--portal-space-page-top-mobile` | 16px |
| `--portal-space-heading-content` | 16px |
| `--portal-space-heading-mobile-bottom` | 16px |
| `--portal-gap-heading` | 12px |
| `--portal-gap-heading-copy` | 6px |
| `--portal-gap-action-icon` | 7px |

### F.2 Spacing lokal Form Pembayaran

- Gap antarfield/form: 11px pada deklarasi tahap 6.
- Gap label ke kontrol: 5px pada deklarasi tahap 6.
- Header ke konten: beberapa deklarasi mobile ditemukan, termasuk margin-bottom 10–12px.
- Gap judul dan ikon header: 10px pada aturan header yang lebih baru.
- Gap ikon dan judul bagian: 9–10px.
- Padding bawah section: 16px.
- Jarak tombol aksi dari konten sebelumnya: margin atas 2px pada aturan tahap 6.
- Tombol utama: gap ikon-teks 8px pada deklarasi tahap 6.

### F.3 Catatan konflik spacing

CSS pembayaran berisi beberapa lapisan aturan historis dan override. Contoh:
- Gap form pernah dideklarasikan 9px, 11px, dan 12px.
- Gap label pernah dideklarasikan 4px, 5px, dan 6px.
- Margin header memiliki beberapa nilai.
- Padding panel berubah menurut breakpoint dan blok media query.

Dokumentasi ini mencatat deklarasi yang ditemukan; tidak menyatakan satu nilai sebagai computed final ketika cascade belum diperiksa di browser.

## G. Standar Responsivitas

### G.1 Breakpoint yang ditemukan

- 760px: breakpoint tablet/mobile pada sejumlah aturan layout.
- 699px: aturan khusus picker dan komponen pembayaran.
- 600px: breakpoint mobile utama pada banyak aturan.
- 380px: breakpoint global yang juga digunakan oleh typography.
- 360px: breakpoint khusus layar sangat sempit pada CSS pembayaran.

### G.2 Perilaku layout

- Form Pembayaran ditata satu kolom pada mobile.
- Pilihan metode pembayaran menggunakan dua kolom untuk Tunai dan QRIS pada aturan yang lebih baru.
- Panel dan kontrol menggunakan `box-sizing: border-box`, `min-width: 0`, dan lebar maksimum untuk mengurangi overflow.
- Teks panjang pada pemilih keluarga menggunakan overflow/ellipsis pada aturan mobile tertentu.
- Picker keluarga tampil sebagai bottom sheet pada ukuran mobile; area daftar dan footer dibuat selebar container.
- Sejumlah aturan pada breakpoint kecil menurunkan padding, gap, ukuran ikon, atau font untuk mencegah tabrakan.

### G.3 Dimensi mobile dan batas kepastian

Ada deklarasi mobile untuk kontrol input 42px, 44px, dan 46px pada blok yang berbeda. Demikian pula tombol metode pembayaran memiliki deklarasi 42px, 44px, 46px, dan 47px pada blok yang berbeda. Karena terdapat beberapa blok media query dan `!important`, nilai computed akhir harus diperiksa dengan browser pada lebar perangkat yang ditentukan.

Screenshot validasi mobile yang diberikan pada Tahap 8 menunjukkan tampilan yang rapi, tidak tampak teks/ikon bertumpuk, dan alur utama dapat dibaca. Screenshot tidak membuktikan computed CSS atau semua breakpoint.

## H. Standar Komponen

Komponen/elemen berikut benar-benar ditemukan pada implementasi Form Pembayaran:

| Komponen | Selector/implementasi | Fungsi |
|---|---|---|
| Header form | `.payment-entry-heading` | Identitas form, judul, subjudul, tombol reset |
| Ikon header | `.payment-entry-icon` | Ikon visual panel |
| Judul bagian | `.payment-form-section-heading` | Penanda Informasi Pembayaran dan Detail Pembayaran |
| Label field | `.payment-field > span` | Label input dan indikator wajib |
| Pemilih keluarga | `.payment-family-picker-trigger` | Membuka daftar keluarga |
| Ringkasan tagihan | `.payment-auto-summary` | Ringkasan keluarga dan tagihan terpilih |
| Item tagihan | `.payment-batch-item` | Pilihan tagihan dan nominal pembayaran |
| Input nominal | `.payment-batch-amount` | Memasukkan nominal per tagihan |
| Kartu Total Dibayarkan | `.payment-batch-total` | Menampilkan total nominal yang akan dibayar |
| Kartu Total Tagihan | `.payment-remaining-card` | Menampilkan sisa/total tagihan |
| Date input | `input[type="date"]` | Tanggal pembayaran |
| Pemilih metode | `PaymentMethodSelector` | Pilihan Tunai atau QRIS |
| Field keterangan | `input[type="text"]` | Keterangan opsional |
| Tombol aksi | `.payment-form-actions .primary-small` | Melanjutkan ke konfirmasi |
| Badge status keluarga | `.payment-family-picker-info > em` | Status tagihan pada daftar keluarga |
| Bottom sheet keluarga | `.payment-family-picker-sheet` | Pencarian dan pemilihan keluarga |

Komponen pemilih metode berada di `src/components/PaymentMethodSelector.tsx`. Komponen form utama berada di `src/components/PaymentEntryPanel.tsx`. Nama file komponen picker keluarga perlu dikonfirmasi dari struktur impor aplikasi sebelum dijadikan rujukan file dalam dokumentasi turunan; selector dan styling-nya ditemukan di `payment-layout.css`.

## I. Aturan Penerapan Master Form

1. Ketentuan ini merupakan aturan historis saat Master Form V1.0 masih aktif; tidak berlaku selama status dokumen nonaktif sementara.
2. Form lama diselaraskan secara bertahap melalui audit per halaman.
3. Layout dapat menyesuaikan kebutuhan dan alur masing-masing halaman.
4. Komponen khusus diperbolehkan selama tetap mengikuti Design System Terpusat.
5. Tidak semua form harus memiliki susunan identik; struktur ditentukan oleh kebutuhan fungsional halaman.
6. Token global digunakan ketika implementasi memang merujuk token tersebut.
7. Styling lokal dan variasi breakpoint harus dicatat secara eksplisit.
8. Perubahan standar harus melalui evaluasi, persetujuan, dan pembaruan versi dokumentasi.
9. Master Form adalah standar visual/implementasi; dokumen ini tidak memberikan izin untuk mengubah business logic atau data.

## J. Catatan Evaluasi Lanjutan

Dua hal berikut adalah catatan evaluasi, **bukan pekerjaan yang telah selesai dan bukan izin perubahan kode**:

1. **Konsistensi format nominal pembayaran.** Screenshot memperlihatkan nominal input per tagihan dalam bentuk angka tanpa pemisah ribuan (misalnya `100000`), sedangkan total menggunakan format rupiah (misalnya `Rp115.000`). Evaluasi harus mempertimbangkan keterbacaan serta pengalaman input angka. Belum ada perubahan yang dilakukan.
2. **Penyajian Total Dibayarkan dan Total Tagihan.** Kedua informasi dapat tampil bersamaan dan pada kondisi tertentu nilainya sama. Perlu dievaluasi apakah label, konteks, dan tujuan masing-masing sudah cukup jelas. Belum ada perubahan yang dilakukan.

Kedua evaluasi memerlukan audit dan persetujuan terpisah sebelum implementasi.

## K. Batas Audit dan Hal yang Belum Dapat Dipastikan

Hal-hal berikut tidak diklaim sebagai fakta final:
- Nilai computed CSS browser untuk seluruh elemen dan breakpoint.
- Dimensi aktual pada setiap perangkat selain perkiraan visual dari screenshot yang diberikan.
- Seluruh state hover/focus/disabled untuk setiap komponen.
- Efek akhir semua deklarasi CSS yang bersaing pada setiap lebar layar.
- Nama/path file komponen picker keluarga yang tepat.
- Apakah semua deklarasi historis masih diperlukan atau dapat dihapus.

Audit ini adalah pembacaan source CSS/TSX dan pemeriksaan screenshot. Tidak ada perubahan implementasi, pengujian browser otomatis, atau build yang dijalankan sebagai bagian dari penyusunan dokumen.

## L. File sumber audit

- `src/components/PaymentEntryPanel.tsx`
- `src/components/PaymentMethodSelector.tsx`
- `src/styles/design-tokens.css`
- `src/styles/form-system.css`
- `src/styles/payment-layout.css`
- `src/styles/payment-details-stage5.css`
- `src/styles/payment-form-stage6.css`
- `src/styles/typography.css`
- `src/main.tsx` (urutan import stylesheet)

---

**Status Master Form V1.0:** NONAKTIF SEMENTARA. Dokumen dipertahankan sebagai arsip historis dan tidak boleh digunakan sebagai acuan aktif sampai diaktifkan kembali secara eksplisit.
