# FINAL FORM — Form Periode Tagihan V2

- **Status resmi:** FINAL FORM — DISETUJUI — DESIGN FREEZE
- **Versi:** V2
- **Persetujuan:** Tampilan, struktur, dan alur form telah diperiksa melalui GitHub Pages Preview dan disetujui pemilik proyek.
- **Tanggal pengesahan implementasi:** 28 Desember 2026
- **PR implementasi:** [#138 — Rebuild Form Periode Tagihan V2](https://github.com/arinurulbahri10/portal-digital-rt02-rw03/pull/138)
- **Merge commit:** `590ca107d5e82e83127db03dc6c9a39891054235`
- **Branch implementasi:** `uiux/rebuild-billing-period-form-v2`
- **Komponen final:** `src/components/BillingPeriodFormV2.tsx`
- **Stylesheet final:** `src/styles/billing-period-form-v2.css`
- **Penghubung produksi:** `src/App.tsx`
- **Form legacy:** `src/components/BillingPeriodForm.tsx` (dipertahankan sebagai referensi/pemulihan; jangan dihapus tanpa persetujuan).

Dokumen ini adalah catatan resmi baseline final Form Periode Tagihan V2. Jika terdapat perbedaan antara implementasi lama, usulan desain baru, atau interpretasi umum Design System dengan baseline yang telah disetujui di sini, baseline Final Form ini yang menjadi acuan untuk form ini.

## 1. Status dan ruang lingkup pembekuan

Form Periode Tagihan V2 telah selesai, diperiksa, disetujui, dan menjadi **FINAL FORM**.

Pembekuan mencakup:
- seluruh struktur dan hierarki visual;
- header, ikon, judul, deskripsi, dan tombol kembali;
- tipografi, warna, ukuran, ketebalan, dan line-height;
- spacing, alignment, dimensi, dan responsivitas;
- label, field, placeholder, teks bantuan, dan indikator wajib;
- panel, section, kartu jenis iuran, border, radius, dan state;
- tombol Simpan Draft, Batal, tambah/hapus jenis iuran;
- susunan dan perilaku layout pada desktop dan mobile.

**Tidak boleh ada perubahan desain, tampilan, atau struktur visual tanpa persetujuan eksplisit pemilik proyek.** Persetujuan untuk pekerjaan lain, perubahan Design System, atau perbaikan halaman lain tidak otomatis menjadi persetujuan untuk mengubah Final Form ini.

Perubahan fungsional, validasi, state, handler, alur, atau integrasi juga harus menjaga perilaku yang telah disetujui dan mengikuti proses persetujuan perubahan proyek. Dokumen ini sendiri tidak memberi kewenangan untuk mengubah business logic.

## 2. Standar visual final

Angka di bawah mendokumentasikan aturan final yang ditemukan pada stylesheet V2 dan baseline yang disetujui. CSS V2 memiliki beberapa lapisan refinement dan media query; karena itu angka yang ditulis sebagai standar akhir harus dibaca bersama selector final dan breakpoint terkait, bukan dianggap bahwa setiap deklarasi awal dalam file berlaku bersamaan.

### 2.1 Header

- Header berada di bagian atas panel form, membentang selebar panel.
- Latar berupa gradasi biru: `#1684ED → #0753B7 → #123B86`.
- Padding mobile: `13px 15px`; tinggi minimum final pada mobile: sekitar `66px`.
- Sudut atas mengikuti panel, radius panel `19px` dan sudut header `18px 18px 0 0`.
- Susunan horizontal: tile ikon dan identitas judul/deskripsi di kiri; tombol kembali di kanan.
- Jarak antar elemen identitas sekitar `9–10px`.

### 2.2 Ikon

- Tile ikon header: `40 × 40px`, radius `10px`, latar putih transparan, ikon putih sekitar `22 × 22px`.
- Ikon tombol kembali: sekitar `20 × 20px`; tombol `36 × 36px`, radius `10px`, border dan latar putih transparan.
- Ikon judul section: area `22 × 22px`, warna `#0875DF`, stroke `1.9`.
- Ikon kontrol/aksi kecil mengikuti ukuran komponen; ikon tombol aksi final sekitar `16 × 16px`.
- Ikon tidak boleh diganti, diperbesar, diperkecil, atau diberi gaya berbeda tanpa persetujuan.

### 2.3 Judul dan typography

- Font family mengikuti token portal: `var(--portal-font-family)`, dengan fallback Plus Jakarta Sans dan sans-serif.
- Judul header: putih, `16px`, weight `800`, line-height `1.2`; pada layar sangat sempit dapat mengikuti clamp/aturan mobile yang ada.
- Deskripsi header: `11px`, weight `500`, line-height `1.3`, warna `#E6F2FF`.
- Judul section: token section title `16px`, weight heading `750`, line-height `1.25`, warna `#25446E`.
- Label field: `13px`, weight `600`, line-height `1.3`, warna `#43566F`.
- Teks input/select: `14px` pada mobile, line-height sekitar `1.3`, warna utama `#172B4D`.
- Ringkasan kartu, teks bantuan, placeholder, dan metadata menggunakan warna slate/biru sekunder sesuai perannya; jangan menaikkan kontras/weight atau mengubah hierarkinya secara sepihak.
- Teks wajib menggunakan indikator merah `#DC2626`.
- Teks bantuan field: sekitar `10px`, weight `500`, line-height `1.4`, warna `#7487A1`.

### 2.4 Warna final utama

| Peran | Nilai |
|---|---|
| Gradasi header | `#1684ED`, `#0753B7`, `#123B86` |
| Judul header | `#FFFFFF` |
| Deskripsi header | `#E6F2FF` |
| Judul section | `#25446E` |
| Ikon section | `#0875DF` |
| Label field | `#43566F` |
| Teks kontrol utama | `#172B4D` |
| Teks sekunder | `#64748B` |
| Bantuan/metadata kartu | `#7487A1` |
| Latar kontrol | `#FBFDFF` |
| Border kontrol | `#CBD9E9` |
| Border panel | `#DBE3EF` |
| Latar panel/kartu | `#FFFFFF` |
| Status kartu lengkap | Latar `#E8F7ED`, teks hijau `#176B3A` |
| Tombol Simpan Draft | Gradasi `#087DF2 → #0754B8`, teks putih |
| Tombol Batal | Latar putih, border biru, teks `#1746A2` |

Warna status, hover, focus, disabled, dan state lain harus tetap mengikuti implementasi final. Jangan menyamakan semua state menjadi satu warna.

### 2.5 Spacing dan alignment

- Panel form: padding luar nol pada panel; isi form menggunakan padding internal.
- Padding form mobile final: horizontal sekitar `14px`, bawah `14px`.
- Jarak vertikal antar kelompok form mobile: sekitar `15px`.
- Jarak label ke kontrol: `5px`; label memiliki tinggi minimum `18px`.
- Jarak grid field mobile: sekitar `11px`.
- Judul section memiliki jarak bawah sekitar `12px`.
- Area tombol mobile: satu kolom, jarak antar tombol `8px`, tanpa margin atas tambahan.
- Tombol aksi mobile memiliki tinggi minimum `48px`.
- Semua alignment, padding, dan jarak yang telah tampak pada preview final merupakan bagian dari baseline yang dibekukan.

### 2.6 Field, label, dan teks bantuan

- Kontrol menggunakan box-sizing border-box, lebar penuh, border tipis, radius `10px`, dan latar `#FBFDFF`.
- Tinggi kontrol final mobile sekitar `42px` (dengan aturan minimum kontrol sesuai selector final).
- Input dan select menggunakan ukuran teks `14px` pada mobile.
- Fokus memakai border biru lembut dan focus ring yang telah ditetapkan; jangan menghilangkan indikator fokus.
- Kode periode bersifat otomatis/read-only sesuai alur yang disetujui.
- Placeholder harus tetap membedakan petunjuk input dan nilai yang sudah diisi.
- Teks bantuan tetap berada dekat field terkait dan tidak boleh dihapus, dipindahkan, atau diubah redaksinya tanpa persetujuan.
- Indikator wajib dan pesan validasi harus tetap terbaca dan konsisten.

### 2.7 Container, section, dan kartu jenis iuran

- Panel utama berlatar putih, border `1px solid #DBE3EF`, radius `19px`, dan shadow lembut.
- Section dipisahkan oleh garis halus; judul section memakai ikon dan warna sesuai standar di atas.
- Kartu jenis iuran: border default `#D9E3F1`, radius `12px`, latar putih.
- Kartu terbuka memiliki border biru lembut; kartu lengkap memiliki border hijau `#B9E4C6` dan latar header hijau muda `#E8F7ED`.
- Ringkasan kartu, ikon expand/collapse, indikator selesai, dan tombol hapus merupakan satu komposisi yang dibekukan.
- Tombol Tambah Jenis Iuran menggunakan border dashed, latar biru sangat muda, dan teks biru.
- Jangan mengubah struktur kartu, urutan field, atau state visualnya tanpa persetujuan eksplisit.

### 2.8 Tombol dan aksi

- **Simpan Draft:** tombol utama dengan gradasi biru, teks dan ikon putih, radius `10px`, tinggi minimum mobile `48px`.
- **Batal:** tombol sekunder berlatar putih, border biru, teks biru, radius `10px`, tinggi minimum mobile `48px`.
- **Tambah Jenis Iuran:** tombol lebar penuh dengan border dashed dan latar biru muda.
- **Hapus jenis iuran:** tombol ikon merah pada latar merah muda; hanya tampil sesuai kondisi jumlah item.
- Label, ikon, urutan, ukuran, dan perilaku visual tombol tidak boleh diubah tanpa persetujuan.

### 2.9 Layout responsif

- Di atas breakpoint mobile, field utama dan field detail iuran dapat menggunakan dua kolom sesuai grid implementasi.
- Pada lebar `600px` ke bawah, grid field berubah menjadi satu kolom dan tombol aksi tersusun vertikal.
- Pada lebar `360px` ke bawah, padding form dan ukuran judul mengikuti aturan compact yang sudah ada; teks tanggal boleh membungkus sesuai aturan final.
- Tidak boleh ada horizontal overflow, field terpotong, atau tombol tertutup oleh navigasi bawah.
- Scroll sampai akhir harus memungkinkan seluruh tombol dan footer terlihat; ruang aman area bawah dan perilaku navigasi harus tetap terjaga.
- Perubahan breakpoint atau strategi layout membutuhkan persetujuan eksplisit.

## 3. Perlindungan dari perubahan global dan komponen bersama

Form V2 menggunakan namespace selector `.billing-period-v2-*` pada stylesheet khusus. Isolasi nama selector membantu membatasi pengaruh, tetapi tidak menghilangkan seluruh risiko dari inheritance, selector global, reset, token, font, cascade order, atau komponen bersama.

Ketentuan perlindungan:
1. Jangan mengubah selector `.billing-period-v2-*`, deklarasi visual, urutan cascade, atau media query Final Form tanpa persetujuan eksplisit.
2. Perubahan pada `design-tokens.css`, `typography.css`, `form-system.css`, stylesheet global, reset, layout aplikasi, atau komponen bersama wajib dievaluasi terhadap Final Form.
3. Jangan mengasumsikan bahwa perubahan global aman hanya karena tidak mengedit file CSS V2.
4. Hindari menambahkan override global atau aturan baru yang menargetkan elemen di dalam V2.
5. Jika perubahan global memang diperlukan untuk halaman lain, pertahankan tampilan V2 melalui solusi yang tidak mengubah baseline final; setiap pengecualian visual untuk V2 tetap memerlukan persetujuan pemilik proyek.
6. Jangan mengganti komponen V2 dengan komponen bersama yang mengubah markup, urutan, dimensi, atau computed style tanpa persetujuan.

## 4. Audit regresi wajib

Setiap perubahan yang berpotensi memengaruhi Final Form—langsung maupun tidak langsung—wajib menjalani audit regresi sebelum digabungkan.

Minimal pemeriksaan:
- Build aplikasi dan pemeriksaan TypeScript/lint yang tersedia.
- Preview terisolasi pada GitHub Pages; jangan menggunakan Vercel sebagai preview proyek.
- Perbandingan screenshot dengan baseline yang disetujui pada mobile, termasuk lebar `≤600px` dan `≤360px`, serta desktop.
- Pemeriksaan computed style/cascade untuk properti yang terdampak, bukan hanya pembacaan deklarasi CSS.
- Pemeriksaan header, judul, ikon, typography, warna, spacing, field, label, bantuan, panel, kartu, tombol, dan layout.
- Uji scroll sampai bagian bawah: Simpan Draft, Batal, footer, dan navigasi bawah tidak saling menutupi.
- Uji interaksi yang relevan: buka/tutup form, pilih periode, tanggal jatuh tempo, target penerima, tambah/hapus jenis iuran, pemilihan jenis, kode periode otomatis, nama tagihan, nominal, validasi, dan Simpan Draft.
- Uji halaman lain yang berbagi token, stylesheet, atau komponen yang berubah untuk mendeteksi dampak lintas halaman.

Jika ada perbedaan visual, regresi fungsi, atau hasil yang belum dapat dipastikan, hentikan proses merge dan laporkan temuan. Jangan memperbaiki tampilan Final Form secara otomatis sebagai bagian dari regresi; minta persetujuan terlebih dahulu.

## 5. Aturan pembersihan dan perapian CSS

Pembersihan CSS wajib berbasis bukti penggunaan dan cascade, bukan perkiraan atau sekadar kemiripan nama.

- Selector hanya boleh dihapus jika terbukti tidak digunakan oleh markup, state, variasi responsif, pseudo-state, atau integrasi yang relevan.
- Aturan hanya boleh dihapus jika terbukti tidak memengaruhi computed style atau tampilan pada seluruh breakpoint/state yang didukung.
- Periksa referensi lintas file, selector turunan, class yang muncul kondisional, media query, urutan cascade, specificity, inheritance, dan pseudo-class sebelum menghapus.
- Jangan menghapus aturan yang dipakai halaman lain.
- Jangan mengubah nilai deklarasi, urutan cascade, specificity, atau breakpoint dalam pekerjaan yang disebut sebagai “cleanup” tanpa persetujuan eksplisit.
- Jangan menggabungkan blok selector berulang hanya untuk mengurangi panjang file. Penggabungan hanya dapat dipertimbangkan jika kesetaraan hasil computed style terbukti pada seluruh breakpoint dan state serta disetujui pemilik proyek.
- Catat selector/aturan yang dihapus, bukti bahwa aturan tidak digunakan, file yang diperiksa, serta hasil build dan regression test.
- Jika bukti tidak cukup, pertahankan aturan tersebut.

### Catatan audit CSS yang telah dilakukan

Audit source sebelumnya mencatat 466 baris, 174 blok selector, dan 86 selector unik pada versi stylesheet saat audit. Tidak ditemukan selector V2 yang tidak memiliki pasangan penggunaan pada komponen yang diperiksa. Tidak ada deklarasi visual yang dihapus; blok berulang dipertahankan karena efek cascade dan computed style seluruh breakpoint belum dibuktikan redundan. Angka historis audit ini bukan klaim bahwa stylesheet saat ini memiliki ukuran yang sama persis.

## 6. Batasan perubahan yang tidak diizinkan oleh dokumen ini

Dokumen Final Form tidak memberi izin untuk:
- mengubah tampilan atau struktur V2;
- mengubah token global atau Design System;
- mengubah fungsi, validasi, state, handler, alur, atau integrasi;
- mengubah database, Supabase, RLS, RPC, atau business logic;
- mengganti route atau tombol produksi;
- menghapus komponen legacy;
- mengubah halaman lain.

Setiap perubahan tersebut harus melalui permintaan, pemeriksaan ruang lingkup, dan persetujuan eksplisit yang sesuai.

## 7. Referensi implementasi dan jejak perubahan

| Referensi | Lokasi |
|---|---|
| Komponen V2 | `src/components/BillingPeriodFormV2.tsx` |
| CSS V2 | `src/styles/billing-period-form-v2.css` |
| Integrasi aplikasi | `src/App.tsx` |
| Komponen legacy | `src/components/BillingPeriodForm.tsx` |
| Master Form | `docs/MASTER-FORM-V1.0.md` |
| PR implementasi | [PR #138](https://github.com/arinurulbahri10/portal-digital-rt02-rw03/pull/138) |
| Commit implementasi sebelum merge | `4c28c99aa6160e72b373665c9d03dceb681b8018` |
| **Commit merge resmi ke main** | **`590ca107d5e82e83127db03dc6c9a39891054235`** |
| Branch dokumentasi ini | `docs/final-form-billing-period-v2-freeze` |

Perubahan dokumentasi berikutnya tidak boleh mengubah kode implementasi Final Form. Setiap revisi terhadap standar atau pengecualian desain harus mencatat tanggal, alasan, persetujuan eksplisit, dan referensi PR/commit terkait.
