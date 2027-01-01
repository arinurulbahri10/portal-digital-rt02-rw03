# MASTER FORM BODY V1.0
**PORTAL DIGITAL RT 02 / RW 03**

- **Status:** FINAL APPROVED
- **Versi:** 1.0
- **Tanggal persetujuan awal:** 1 Januari 2027
- **Riwayat revisi:** 1 Januari 2027 — tinggi Input Standar, Dropdown, Date Input, tombol Upload File, dan Search Input diubah dari 44px menjadi 42px. Tinggi tombol aksi tetap 44px.
- **Lokasi:** `docs/MASTER-FORM-BODY-V1.0.md`
- **Acuan header:** `docs/MASTER-HEADER-FORM-V1.0.md`
- **Acuan Design System:** token global yang sudah berlaku pada proyek.
- **Ruang lingkup:** standar visual, komponen, dan perilaku area isi form.
- **Batas perubahan:** dokumen ini tidak mengubah kode aplikasi, CSS, business logic, database, Supabase, RLS, RPC, konfigurasi produksi, maupun alur data.

> Dokumen ini mencatat spesifikasi yang telah disetujui. Implementasi kode pada halaman-halaman yang ada tidak otomatis dinyatakan sesuai; setiap halaman tetap perlu diaudit dan perubahan implementasinya memerlukan persetujuan terpisah.

---

## 1. Tujuan dan Prinsip

MASTER FORM BODY V1.0 menjadi acuan bersama untuk merancang, mengaudit, dan menyelaraskan area isi form pada Portal Digital RT 02 / RW 03.

Prinsip utama:
1. Standar bersama menjaga konsistensi tipografi, warna, dimensi, spacing, dan perilaku komponen.
2. Mobile menjadi acuan utama ukuran komponen.
3. Desktop menggunakan bahasa visual dan standar komponen yang sama, dengan penyesuaian ruang yang telah ditetapkan.
4. Tidak semua form harus memiliki susunan atau komponen yang identik; struktur mengikuti kebutuhan fungsional halaman.
5. Komponen khusus boleh memiliki variasi jika ada alasan fungsional, dicatat sebagai pengecualian, dan disetujui sebelum implementasi.
6. Standar ini melengkapi MASTER HEADER FORM V1.0. Header dan body adalah dua acuan yang berbeda tetapi saling terhubung.
7. Persetujuan spesifikasi tidak otomatis menjadi izin untuk mengubah kode atau data aplikasi.

## 2. Container Utama

| Properti | Spesifikasi |
|---|---|
| Background isi form | `#FFFFFF` |
| Border container | `1px solid #D7E3F1` |
| Shadow | Tidak digunakan |
| Radius sudut bawah | 12px |
| Hubungan header dan body | Menyatu langsung, tanpa gap |
| Padding horizontal mobile | 16px |
| Padding horizontal desktop | 24px |

Background halaman tetap mengikuti Design System global, yaitu `#E3F1FD`. MASTER FORM BODY tidak mendefinisikan ulang token background halaman.

Radius bagian atas mengikuti struktur header dan container yang menyatu; dokumen ini tidak menetapkan angka radius atas baru.

## 3. Tipografi

Font family mengikuti font global Design System dan tidak diduplikasi atau dioverride oleh Master Body.

| Elemen | Ukuran | Weight | Warna |
|---|---:|---:|---|
| Label field | 12px | 700 | Mengikuti standar label |
| Teks input | 13px | 500 | `#263445` |
| Placeholder | 13px | 400 | `#94A3B8` |
| Judul section | 14px | 700 | Mengikuti standar teks |
| Helper text | 11px | 400 | `#64748B` |
| Error message | 11px | 400 | `#DC2626` |
| Angka nominal Rupiah | 15px | 700 | Mengikuti standar teks |
| Prefix `Rp` | 13px | 500 | Mengikuti standar teks |
| Teks tombol | 14px | 700 | Mengikuti jenis tombol |
| Nama file terpilih | 12px | 600 | Mengikuti standar teks |
| Ukuran file | 11px | 400 | `#64748B` |

## 4. Spacing

| Hubungan elemen | Jarak |
|---|---:|
| Antar-field (akhir satu field group ke awal berikutnya) | 14px |
| Label ke input standar | 6px |
| Judul section ke field pertama | 16px |
| Antar-section | 24px |
| Ikon section ke teks judul | 10px |
| Helper/error text dari input | 4px |
| Konten terakhir ke tombol aksi | 16px |
| Jarak antar tombol aksi | 8px |

Padding horizontal isi form mengikuti ukuran pada Bagian 2. Padding tersebut berlaku untuk konten body, bukan otomatis untuk halaman atau header.

## 5. Input Standar

| Properti | Spesifikasi |
|---|---|
| Tinggi | 42px |
| Radius | 8px |
| Border | 1px solid `#D7E3F1` |
| Background | `#FFFFFF` |
| Padding horizontal | 12px |
| Ukuran teks | 13px |
| Weight teks input | 500 |
| Warna teks | `#263445` |
| Ukuran placeholder | 13px |
| Weight placeholder | 400 |
| Warna placeholder | `#94A3B8` |

Teks berada di tengah secara vertikal. Jangan menambahkan padding vertikal yang membuat tinggi total kontrol melebihi standar 42px.

## 6. Dropdown

Dropdown mengikuti standar input utama:
- Tinggi 42px.
- Radius 8px.
- Border 1px solid `#D7E3F1`.
- Background `#FFFFFF`.
- Padding horizontal 12px.
- Teks pilihan 13px / 500, warna `#263445`.
- Placeholder 13px / 400, warna `#94A3B8`.
- Ikon panah 16 × 16px, warna `#64748B`.

## 7. Date Input

Date Input mengikuti standar input utama:
- Tinggi 42px.
- Radius 8px.
- Border 1px solid `#D7E3F1`.
- Background `#FFFFFF`.
- Padding horizontal 12px.
- Teks 13px, warna `#263445`.
- Ikon kalender 16 × 16px, warna `#64748B`.

## 8. Textarea

| Properti | Spesifikasi |
|---|---|
| Tinggi minimum | 88px |
| Padding | 12px pada semua sisi |
| Font | 13px / 400 |
| Warna teks | `#263445` |
| Warna placeholder | `#94A3B8` |
| Background | `#FFFFFF` |
| Border | 1px solid `#D7E3F1` |
| Radius | 8px |
| Perilaku tinggi | Dapat bertambah mengikuti isi |
| Scroll horizontal | Tidak diperbolehkan |

## 9. Nominal Rupiah

- Prefix `Rp` selalu terlihat, termasuk ketika kolom masih kosong.
- Pengguna memasukkan angka saja.
- Pemisah ribuan menggunakan titik (`.`) dan terbentuk otomatis saat pengguna mengetik.
- Tidak menggunakan angka desimal atau koma.
- Contoh tampilan: `Rp 50.000`.
- Angka nominal menggunakan ukuran 15px / 700.
- Prefix `Rp` menggunakan ukuran 13px / 500.

Aturan tampilan dan format input di atas tidak menetapkan perubahan skema database atau cara penyimpanan data. Pengolahan nilai untuk penyimpanan harus mengikuti kontrak data aplikasi yang sudah berlaku dan diaudit secara terpisah.

## 10. Checkbox

| Properti | Spesifikasi |
|---|---|
| Ukuran kotak | 18 × 18px |
| Border normal | `#CBD5E1` |
| Background normal | `#FFFFFF` |
| Background terpilih | `#1769D2` |
| Tanda centang | Putih |
| Jarak kotak ke teks | 8px |

Susunan dan jarak antaropsi dapat menyesuaikan kebutuhan halaman tanpa mengubah standar visual kotak pilihan.

## 11. Radio Button

| Properti | Spesifikasi |
|---|---|
| Ukuran lingkaran | 18 × 18px |
| Border normal | `#CBD5E1` |
| Border terpilih | `#1769D2` |
| Titik tengah terpilih | `#1769D2` |
| Background | `#FFFFFF` |
| Jarak lingkaran ke teks | 8px |

Radio Button digunakan untuk pilihan tunggal. Susunan pilihan dapat menyesuaikan kebutuhan halaman.

## 12. Upload File

### 12.1 Tombol unggah

| Properti | Spesifikasi |
|---|---|
| Tinggi | 42px |
| Radius | 8px |
| Border | 1px dashed `#D7E3F1` |
| Background | `#FFFFFF` |
| Ikon upload | 18 × 18px |
| Warna ikon | `#1769D2` |
| Teks | 13px / 600 |
| Warna teks | `#263445` |

### 12.2 File setelah dipilih

File terpilih ditampilkan sebagai kartu satu baris yang memuat:
- Ikon dokumen.
- Nama file.
- Ukuran file.
- Tombol hapus (X).

| Properti | Spesifikasi |
|---|---|
| Background | `#FFFFFF` |
| Border | 1px solid `#D7E3F1` |
| Radius | 8px |
| Nama file | 12px / 600 |
| Ukuran file | 11px / 400 |
| Warna ukuran file | `#64748B` |

Nama file yang terlalu panjang dipotong secara proporsional agar tidak merusak layout mobile.

## 13. Search Input

Search Input mengikuti dimensi dasar input standar:
- Tinggi 42px.
- Radius 8px.
- Border 1px solid `#D7E3F1`.
- Background `#FFFFFF`.
- Padding horizontal 12px.
- Teks 13px.
- Ikon pencarian 16 × 16px, warna `#64748B`.
- Placeholder 13px / 400, warna `#94A3B8`.

## 14. Section Heading dan Ikon

Ikon hanya digunakan pada judul section, bukan di dalam input, label, helper text, placeholder, atau nilai input.

| Properti | Spesifikasi |
|---|---|
| Ukuran wadah ikon | 36 × 36px |
| Ukuran ikon | 20 × 20px |
| Ketebalan stroke | 2px |
| Warna ikon | `#1769D2` |
| Background wadah | `#E5F0FF` |
| Jarak ikon ke judul | 10px |

Penggunaan ikon bersifat sesuai kebutuhan section; tidak semua field harus memiliki ikon.

## 15. Kondisi Komponen

### 15.1 Normal
Mengikuti spesifikasi dasar masing-masing komponen.

### 15.2 Focus
- Border berubah menjadi `#3981E8`.
- Ketebalan border tetap 1px.
- Tidak menggunakan shadow.
- Background tetap putih.
- Tinggi dan radius tidak berubah.

### 15.3 Error
- Border berubah menjadi `#DC2626`, ketebalan 1px.
- Background tetap putih.
- Pesan error 11px / 400, warna `#DC2626`.
- Jarak pesan 4px di bawah input.
- Pesan error menggantikan helper text normal agar tidak menumpuk.

### 15.4 Disabled
- Background `#F1F5F9`.
- Warna teks `#94A3B8`.
- Border 1px solid `#D7E3F1`.
- Tinggi dan radius mengikuti komponen masing-masing.
- Tidak menerima input atau interaksi.

### 15.5 Read-only
- Background `#FFFFFF`.
- Warna teks `#263445`.
- Border 1px solid `#D7E3F1`.
- Tinggi dan radius mengikuti komponen masing-masing.
- Nilai dapat dibaca dan disalin, tetapi tidak dapat diubah.

## 16. Helper Text dan Label Wajib/Opsional

### 16.1 Helper Text
- Ukuran 11px.
- Weight 400.
- Warna `#64748B`.
- Jarak 4px dari input.
- Jika terjadi error, helper text digantikan pesan error.

### 16.2 Label wajib dan opsional
- Field wajib menggunakan tanda bintang (`*`) setelah label.
- Warna tanda bintang `#DC2626`.
- Field opsional tidak memerlukan tanda khusus.
- Keterangan “Opsional” boleh ditambahkan jika diperlukan.

## 17. Tombol Aksi

| Properti | Spesifikasi |
|---|---|
| Tinggi | 44px |
| Radius | 8px |
| Teks | 14px / 700 |
| Jarak antar tombol | 8px |
| Lebar dua tombol berdampingan | Sama besar, 50:50 |
| Jarak konten terakhir ke tombol | 16px |
| Posisi | Di bagian paling bawah setelah seluruh isi form |
| Sticky/fixed | Tidak digunakan |

### 17.1 Tombol utama
- Background normal `#1769D2`.
- Teks putih.
- Background active `#0753B7`.

### 17.2 Tombol sekunder
- Background normal `#F0F4F9`.
- Teks `#536A86`.
- Tanpa border.
- Background active `#E2E8F0`.

### 17.3 Disabled
- Background `#F1F5F9`.
- Teks `#94A3B8`.

### 17.4 Loading tombol utama
- Background tetap `#1769D2`.
- Spinner putih.
- Teks berubah menjadi “Menyimpan...”.
- Tombol dinonaktifkan sementara untuk mencegah klik berulang.

Jika hanya ada satu tombol aksi, lebar dapat mengikuti kebutuhan halaman; aturan 50:50 berlaku ketika dua tombol digunakan berdampingan.

## 18. Notifikasi

### 18.1 Success notification
| Properti | Spesifikasi |
|---|---|
| Background | `#DCFCE7` |
| Warna teks | `#166534` |
| Ikon | Hijau |
| Ukuran teks | 12px |

### 18.2 Error notification
Mengikuti pola error yang sudah tersedia di sistem. Dokumen ini tidak menetapkan warna atau gaya notifikasi error baru. Pola dialog error yang ada tidak otomatis dianggap sebagai standar semua jenis toast atau inline notification.

## 19. Validasi Form

Ketika pengguna menekan tombol Simpan:
1. Validasi dijalankan.
2. Pesan error muncul tepat di bawah field yang bermasalah.
3. Border field bermasalah berubah menjadi `#DC2626`.
4. Fokus diarahkan ke kesalahan pertama.
5. Data yang sudah diisi tetap dipertahankan.

Pesan error menggunakan ukuran 11px / 400, warna `#DC2626`, dan jarak 4px dari input.

## 20. Skeleton Loading

- Placeholder menyerupai struktur form sebenarnya.
- Menggunakan warna abu-abu muda.
- Ukuran placeholder mengikuti komponen yang akan ditampilkan.
- Setelah data selesai dimuat, skeleton diganti dengan form sebenarnya.
- Hindari menampilkan area kosong yang dapat membuat pengguna mengira aplikasi macet.

## 21. Empty State

Ketika bagian form atau daftar belum memiliki data:
- Tampilkan ikon ilustrasi sederhana.
- Tampilkan judul singkat dan jelas, misalnya “Belum Ada Data”.
- Tampilkan keterangan singkat tentang kondisi tersebut.
- Tampilkan tombol tindakan hanya jika relevan.
- Jaga tampilan tetap sederhana dan tidak terlalu besar pada layar mobile.

## 22. Perilaku Proses Simpan

Ketika form sedang disimpan:
1. Tombol Simpan menampilkan spinner.
2. Teks tombol berubah menjadi “Menyimpan...”.
3. Tombol dinonaktifkan sementara.
4. Klik berulang dicegah.
5. Data form tetap dipertahankan selama proses.
6. Jika berhasil, tampilkan notifikasi sukses.
7. Jika gagal, tampilkan notifikasi error dan pertahankan data agar pengguna dapat memperbaiki atau mencoba kembali.

Notifikasi sukses dan error mengikuti ketentuan pada Bagian 18.

## 23. Responsivitas

### 23.1 Mobile
- Mobile menjadi acuan utama ukuran komponen.
- Padding horizontal body 16px.
- Komponen mengikuti dimensi yang telah ditetapkan dalam dokumen ini.
- Tidak boleh terjadi scroll horizontal akibat layout form.

### 23.2 Desktop
- Padding horizontal body 24px.
- Standar warna, tipografi, border, radius, dan komponen tetap sama.
- Lebar konten mengikuti kebutuhan halaman.
- Form tidak dipaksa melebar memenuhi seluruh layar.
- Penyesuaian ruang diperbolehkan tanpa mengubah standar visual bersama.

### 23.3 Design System
MASTER FORM BODY tidak mengubah atau mendefinisikan ulang token global Design System. Font family tetap diwarisi dari Design System.

## 24. Konsistensi dan Pengecualian

Semua halaman form menggunakan MASTER FORM BODY V1.0 sebagai acuan bersama.

Pengecualian diperbolehkan apabila:
1. Ada alasan fungsional yang jelas.
2. Bagian yang berbeda disebutkan secara spesifik.
3. Alasan dan dampaknya dijelaskan.
4. Persetujuan diperoleh sebelum implementasi.
5. Pengecualian dicatat agar tidak dianggap sebagai perubahan standar global.

Master Body tidak memaksa seluruh form memiliki susunan yang sama. Variasi layout dan komponen dapat mengikuti kebutuhan halaman selama prinsip konsistensi dipertahankan.

## 25. Hubungan dengan Dokumen Lain

- **Design System Terpusat:** menjadi sumber token global, termasuk font family dan background halaman.
- **MASTER HEADER FORM V1.0:** mengatur identitas visual area header form.
- **MASTER FORM BODY V1.0:** mengatur area isi form, komponen, state, dan perilaku form.

Ketiga acuan tersebut saling melengkapi dan tidak boleh saling mengubah cakupan secara sepihak.

## 26. Batas Audit dan Implementasi

Dokumen ini merupakan standar spesifikasi yang telah disetujui, bukan laporan bahwa seluruh halaman sudah menerapkannya.

Pembuatan dokumen ini:
- Tidak mengubah komponen React/TypeScript.
- Tidak mengubah CSS atau token Design System.
- Tidak mengubah business logic, validasi bisnis, atau alur transaksi.
- Tidak mengubah database, Supabase, RLS, atau RPC.
- Tidak mengubah konfigurasi produksi.
- Tidak menghapus CSS lama.
- Tidak melakukan merge atau deploy.

Penerapan pada halaman tertentu harus melalui audit implementasi, rencana perubahan, persetujuan, dan PR implementasi tersendiri. Untuk preview, proyek tetap menggunakan GitHub Pages; Vercel tidak digunakan.

---

**MASTER FORM BODY V1.0 — FINAL APPROVED**
