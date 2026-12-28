# FINAL FORM — Form Periode Tagihan V2

- **Status:** FINAL FORM — DESIGN FREEZE
- **Versi:** V2 (approved visual and functional validation)
- **Branch:** `uiux/rebuild-billing-period-form-v2`
- **Component:** `src/components/BillingPeriodFormV2.tsx`
- **Stylesheet:** `src/styles/billing-period-form-v2.css`
- **Status produksi:** V2 menjadi implementasi yang dipanggil oleh tombol produksi setelah PR #138 di-merge.
- **Legacy fallback/reference:** `src/components/BillingPeriodForm.tsx` dipertahankan; jangan dihapus.

## 1. Design freeze

Seluruh tampilan dan struktur visual V2 yang telah disetujui merupakan baseline final, termasuk header, ikon, judul/subjudul, typography, warna, spacing, field, bantuan, container, kartu, border, radius, tombol, dan responsive layout.

Tidak boleh ada perubahan visual atau struktural pada V2 tanpa persetujuan eksplisit pemilik proyek. Perubahan Design System, token global, stylesheet global, atau komponen bersama wajib diperiksa agar tidak mengubah computed style maupun tampilan V2.

## 2. Functional freeze

Pertahankan seluruh state, handlers, validasi, alur pembuatan periode, pemilihan penerima, pengelolaan jenis iuran, dan integrasi yang sudah divalidasi. Tidak ada izin perubahan database, Supabase, RLS, RPC, atau business logic dari dokumen ini.

## 3. CSS audit

Audit source dilakukan pada stylesheet V2 dan komponen TSX pada branch ini.

| Pemeriksaan | Hasil |
|---|---|
| Ukuran stylesheet saat audit | 19.226 karakter; 466 baris |
| Blok selector CSS terdeteksi | 174 |
| Selector unik terdeteksi | 86 |
| Selector V2 yang tidak ditemukan pada komponen | 0 |
| Selector yang muncul di lebih dari satu blok | Ada; beberapa muncul 2–7 kali |
| Referensi selector V2 pada stylesheet global/halaman lain yang diperiksa | Tidak ditemukan |

### Keputusan pembersihan

- **CSS dihapus:** Tidak ada. Audit tidak menemukan selector V2 yang terbukti tidak digunakan oleh komponen.
- **CSS dipertahankan:** Semua aturan yang masih membentuk elemen dan state V2.
- **CSS dirapikan:** Ditambahkan penanda DESIGN FREEZE dan catatan audit di bagian atas stylesheet; tidak ada deklarasi visual yang diubah.
- **Blok selector berulang:** Dipertahankan untuk saat ini. Blok tersebut merupakan lapisan refinement bertahap dan cascade-nya menentukan nilai akhir pada breakpoint tertentu. Tanpa computed-style browser dan screenshot regression pada breakpoint yang didukung, penggabungan atau penghapusan berisiko mengubah tampilan final.

Audit ini tidak mengklaim bahwa setiap deklarasi berulang secara semantik wajib ada; keputusan aman saat ini adalah tidak menghapus deklarasi yang dampak cascade-nya belum terbukti redundan.

## 4. Perlindungan perubahan berikutnya

1. Perubahan V2 visual/struktur wajib mendapat persetujuan eksplisit.
2. Setiap perubahan CSS global atau komponen bersama harus menjalani regression check terhadap V2.
3. Jangan menambah override berulang untuk mengatasi perubahan pada halaman lain.
4. Jangan mengubah fungsi, validasi, alur, atau integrasi yang telah disetujui.
5. Jangan mengubah database, Supabase, RLS, RPC, atau business logic tanpa persetujuan terpisah.
6. Komponen form lama tetap disimpan sebagai cadangan dan referensi.

## 5. Validasi sebelum merge

Setelah perubahan dokumentasi/komentar non-visual ini:
- Jalankan kembali Portal Build dan GitHub Pages Preview.
- Periksa preview mobile dan breakpoint kecil terhadap screenshot desain final.
- Uji alur tombol produksi, navigasi kembali/batal, simpan draft, validasi input, serta alur pembuatan periode.
- Periksa halaman lain yang relevan untuk memastikan tidak ada dampak lintas halaman.

**Batasan audit:** pemeriksaan ini berbasis source selector dan cascade. Nilai computed browser serta seluruh breakpoint belum dapat diklaim tervalidasi hanya dari pembacaan CSS. PR tidak boleh dinyatakan siap merge sampai workflow terbaru sukses dan regression visual/fungsional selesai.
