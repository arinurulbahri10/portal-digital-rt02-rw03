# MASTER HEADER FORM V1.0
**PORTAL DIGITAL RT 02 / RW 03**

- **Status:** Draft dokumentasi — spesifikasi inti berdasarkan Master Form V1.0 yang telah disetujui.
- **Versi:** 1.0
- **Lokasi:** `docs/MASTER-HEADER-FORM-V1.0.md`
- **Acuan:** Implementasi Form Pembayaran yang telah disetujui dan dokumentasi `docs/MASTER-FORM-V1.0.md`.
- **Ruang lingkup:** Standar visual header untuk seluruh halaman form.
- **Batas perubahan:** Dokumen ini tidak mengubah kode, alur bisnis, validasi, database, Supabase, RLS, atau RPC.

> Tujuan Master Header adalah menyamakan identitas visual seluruh header form. Judul, subjudul, ikon, dan keberadaan tombol dapat menyesuaikan konteks halaman, tetapi sistem visual dan aturan penempatannya harus konsisten.

---

## 1. Tujuan

MASTER HEADER FORM V1.0 menjadi acuan tunggal untuk merancang, mengaudit, dan menyelaraskan header pada seluruh halaman form Portal Digital RT 02 / RW 03.

Dengan standar ini:
- Seluruh form memiliki identitas header yang sama.
- Ukuran dan gaya elemen header tidak berbeda tanpa alasan dan persetujuan.
- Form baru dapat menggunakan pola header yang sudah disepakati.
- Audit tampilan dapat membandingkan setiap header terhadap spesifikasi yang sama.

## 2. Prinsip Utama

1. **Satu identitas:** seluruh halaman form menggunakan bahasa visual header yang sama.
2. **Konsisten dalam ukuran:** elemen dengan fungsi sama menggunakan dimensi dan typography yang sama.
3. **Fleksibel dalam konten:** teks judul, subjudul, ikon, dan tombol mengikuti kebutuhan halaman.
4. **Tidak mengubah fungsi:** penerapan header tidak boleh mengubah alur atau fungsi form.
5. **Persetujuan terjaga:** perubahan pada spesifikasi yang sudah disetujui harus mendapat persetujuan terlebih dahulu.

## 3. Struktur Header

Struktur dasar header terdiri dari:

- Area ikon di sisi kiri.
- Area teks yang memuat judul dan subjudul.
- Area aksi di sisi kanan, apabila halaman memerlukan tombol kembali, tutup, atau aksi header lain yang telah disetujui.

Susunan ikon dan teks harus sejajar secara vertikal. Area teks menggunakan ruang yang tersedia dan tidak boleh bertabrakan dengan area aksi.

Teks judul dan subjudul boleh berbeda antarhalaman. Struktur, hierarki, dan gaya visualnya tetap mengikuti Master Header.

## 4. Spesifikasi Visual yang Disetujui

### 4.1 Latar Header

| Properti | Spesifikasi |
|---|---|
| Warna/gradient | `#1684ED → #0753B7 → #123B86` |
| Arah dan komposisi gradient | Mengikuti implementasi Master Form yang disetujui |
| Warna judul | `#FFFFFF` |
| Warna subjudul | `#E6F2FF` |
| Font family | Plus Jakarta Sans |

### 4.2 Padding dan Area Ikon

| Elemen | Spesifikasi |
|---|---:|
| Padding header mobile | 13px atas-bawah, 15px kiri-kanan |
| Kotak ikon | 40 × 40px |
| Ikon di dalam kotak | 22 × 22px |
| Jarak ikon ke area teks | Mengikuti komposisi Master Header; deklarasi acuan yang ditemukan adalah 10px |

Ikon boleh berbeda sesuai konteks form, tetapi ukuran kotak, ukuran ikon, posisi, dan karakter tampilannya harus konsisten.

### 4.3 Typography Header

| Elemen | Font size | Font weight | Line-height |
|---|---:|---:|---:|
| Judul | 16px | 800 | 1.2 |
| Subjudul | 11px | 500 | 1.3 |

Judul dan subjudul menggunakan font Plus Jakarta Sans. Isi teks dapat berbeda sesuai nama dan keterangan form, tetapi ukuran, ketebalan, warna, serta hierarkinya tetap.

## 5. Standar Tombol Kembali atau Tutup

Tombol aksi di sisi kanan merupakan elemen opsional berdasarkan kebutuhan halaman. Tidak semua form wajib menampilkan tombol yang sama.

Jika digunakan, tombol harus mengikuti dimensi acuan berikut:

| Elemen | Spesifikasi acuan |
|---|---:|
| Area tombol | 36 × 36px |
| Ikon tombol | 20 × 20px |

Aturan:
- Posisi tombol berada di area aksi sisi kanan header.
- Tombol tidak boleh menggeser atau menutupi judul dan subjudul.
- Jenis ikon dan fungsi tombol mengikuti kebutuhan halaman.
- Tombol kembali dan tombol tutup tidak boleh dianggap memiliki fungsi yang sama hanya karena tampilannya serupa.
- Jika suatu form tidak membutuhkan tombol aksi, area tersebut boleh tidak ditampilkan.

**Catatan validasi:** dimensi 36 × 36px dan ikon 20 × 20px tercatat pada tombol reset header Form Pembayaran. Penerapannya sebagai standar tombol kembali/tutup lintas-form perlu dikonfirmasi melalui validasi visual sebelum dianggap final. Warna, latar, border, radius, dan state tombol lintas-form juga belum ditetapkan oleh dokumen ini.

## 6. Aturan Layout dan Perilaku

- Header membentang mengikuti lebar container form.
- Padding horizontal dan vertikal mengikuti spesifikasi Master Header pada breakpoint yang berlaku.
- Ikon, teks, dan area aksi tersusun dalam satu baris.
- Judul dan subjudul tersusun vertikal.
- Teks panjang harus ditangani agar tidak bertabrakan dengan ikon atau tombol.
- Area teks boleh menggunakan ruang fleksibel, sedangkan area ikon dan aksi mempertahankan ukuran acuannya.
- Header tidak boleh menyebabkan overflow horizontal.
- Konten header harus tetap terbaca pada layar ponsel yang sempit.

## 7. Aturan Responsive

### 7.1 Mobile

Mobile menjadi acuan utama validasi header.

- Padding mobile mengikuti nilai yang disetujui.
- Ukuran kotak ikon, ikon, judul, dan subjudul tidak diubah sembarangan.
- Area aksi tetap mudah dikenali dan tidak bertabrakan dengan teks.
- Judul panjang harus ditangani secara terukur tanpa mengubah hierarki header.

### 7.2 Desktop

- Header tetap menggunakan identitas visual yang sama.
- Lebar mengikuti container form.
- Penyesuaian layout diperbolehkan jika dibutuhkan oleh ruang layar.
- Ukuran dan gaya elemen tidak boleh berbeda tanpa keputusan desain yang terdokumentasi.

**Catatan:** nilai padding desktop, breakpoint khusus header, dan aturan judul sangat panjang belum ditetapkan dalam spesifikasi ini.

## 8. Aturan Penerapan pada Seluruh Form

Setiap halaman form wajib:
1. Menggunakan gradient, font, warna teks, dan hierarki typography Master Header.
2. Menggunakan ukuran kotak ikon 40 × 40px dan ikon 22 × 22px.
3. Menggunakan typography judul 16px/800 dan subjudul 11px/500.
4. Menggunakan padding mobile 13px 15px.
5. Menjaga susunan ikon, teks, dan area aksi sesuai struktur Master Header.
6. Menggunakan tombol aksi hanya apabila dibutuhkan oleh fungsi halaman.
7. Tidak membuat variasi header lokal tanpa alasan dan persetujuan.
8. Menjaga agar perubahan header tidak mengubah fungsi form.

## 9. Pengelolaan Implementasi dan CSS

- Utamakan satu sumber style bersama untuk header form.
- Hindari deklarasi CSS duplikat atau override yang saling bertentangan.
- Pastikan komponen header menggunakan aturan yang jelas dan konsisten.
- Periksa urutan import stylesheet, cascade, specificity, dan media query.
- Periksa hasil akhir pada browser; angka deklarasi CSS saja tidak membuktikan nilai computed.
- Jangan menghapus CSS lama sebelum memastikan selector, pemakaian, dan dampak cascade-nya.
- Style khusus halaman hanya boleh mengatur konten yang memang spesifik, bukan diam-diam mengubah identitas Master Header.

## 10. Checklist Audit Header

Header pada setiap form dinyatakan sesuai apabila:

- [ ] Gradient dan warna teks sesuai Master Header.
- [ ] Font family menggunakan Plus Jakarta Sans.
- [ ] Padding mobile sesuai spesifikasi.
- [ ] Kotak ikon berukuran 40 × 40px.
- [ ] Ikon berukuran 22 × 22px.
- [ ] Judul 16px dengan weight 800 dan line-height 1.2.
- [ ] Subjudul 11px dengan weight 500 dan line-height 1.3.
- [ ] Susunan ikon, teks, dan area aksi rapi.
- [ ] Tombol aksi, jika ada, tidak bertabrakan dengan teks.
- [ ] Tidak ada overflow atau konten terpotong pada ukuran layar yang diuji.
- [ ] Hasil akhir sudah diperiksa melalui GitHub Pages Preview sebelum dinyatakan sesuai.

## 11. Status Spesifikasi

| Elemen | Status |
|---|---|
| Gradient header | Disetujui berdasarkan Master Form V1.0 |
| Font family | Disetujui berdasarkan Master Form V1.0 |
| Warna judul dan subjudul | Disetujui berdasarkan Master Form V1.0 |
| Padding mobile 13px 15px | Disetujui |
| Kotak ikon 40 × 40px | Disetujui |
| Ikon 22 × 22px | Disetujui |
| Judul 16px / 800 / line-height 1.2 | Disetujui |
| Subjudul 11px / 500 / line-height 1.3 | Disetujui |
| Jarak ikon ke teks 10px | Tercatat pada acuan; perlu konfirmasi sebagai aturan lintas-form |
| Tombol aksi opsional | Prinsip disepakati |
| Ukuran tombol 36 × 36px dan ikon 20 × 20px | Perlu validasi lintas-form |
| Warna, border, radius, dan state tombol aksi | Menunggu validasi |
| Padding desktop dan breakpoint header | Menunggu validasi |
| Perilaku judul/subjudul sangat panjang | Menunggu validasi |

## 12. Aturan Perubahan dan Persetujuan

- Spesifikasi yang telah disetujui menjadi acuan tetap.
- Perubahan terhadap spesifikasi yang telah disetujui memerlukan persetujuan terlebih dahulu.
- Item yang masih menunggu validasi tidak boleh dianggap sebagai standar final.
- Persetujuan dokumen tidak otomatis menjadi izin untuk mengubah kode, membuat PR implementasi, merge, atau deploy.
- Setiap perubahan versi harus mencatat bagian yang berubah dan alasan perubahan.

---

## 13. Penutup

MASTER HEADER FORM V1.0 menjadi standar identitas header seluruh halaman form Portal Digital RT 02 / RW 03.

**Satu identitas visual untuk seluruh form; konten dapat menyesuaikan, tetapi standar header tetap konsisten.**

Dokumen ini merupakan dokumentasi spesifikasi. Penerapan teknis ke seluruh form dilakukan melalui audit dan persetujuan implementasi secara terpisah.
