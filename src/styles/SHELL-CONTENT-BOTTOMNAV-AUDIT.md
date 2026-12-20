# Audit Content Frame & Mobile Bottom Navigation — Tahap 1.4

Branch: `refactor/ui-layout-architecture`  
PR: #80 (Draft)  
Scope: content frame, bottom navigation, mobile safe-area and Menu Lainnya  
Audit type: source and cascade inspection; no visual changes

## 1. Struktur komponen

- `App.tsx` membungkus halaman di `.content` di dalam `.main-area`.
- `MobileBottomNav.tsx` merender lima item navigasi utama: Dashboard, Data Keluarga, Iuran, Pembayaran, dan Lainnya.
- `MobileMoreMenu.tsx` merender halaman Menu Lainnya, grup menu, grid item, dan aksi keluar.
- Halaman Menu Lainnya adalah page component; jangan menjadikan seluruh aturan `.mobile-more-page` bagian dari shell global.

## 2. Perilaku responsif

| Viewport | Content frame | Bottom navigation |
|---|---|---|
| `>=761px` | Konten berada di main area setelah offset sidebar. | Tersembunyi. |
| `601–760px` | Main area menggunakan lebar penuh saat drawer menjadi navigasi tambahan. | Tersembunyi. |
| `<=600px` | Konten menggunakan padding mobile dan ruang bawah untuk navigasi tetap. | Fixed di bawah layar, lima kolom, memperhitungkan safe-area bawah. |
| `<=380px` | Beberapa padding dan komposisi halaman dipadatkan. | Tetap mengikuti pola lima kolom; ukuran label dan item perlu diuji visual. |

## 3. Temuan content frame

1. `.content` memiliki aturan dasar di `shell-layout.css`, tetapi legacy `index.css` masih memuat banyak perubahan padding, width, max-width, margin, dan safe-area.
2. Selector `.content` juga dipakai sebagai scope untuk banyak halaman dan komponen. Karena itu, tidak semua deklarasi `.content` merupakan shell; banyak yang page-specific.
3. `mobile-layout.css` mengatur posisi awal konten/heading pada mobile, tetapi juga memuat sejumlah selector halaman (billing tabs, family toolbar, report heading, dan first-content surfaces).
4. Padding bawah mobile harus tetap memberi ruang untuk bottom navigation dan safe-area. Pemindahan aturan content tanpa menghitung tinggi navigasi dapat membuat konten terakhir tertutup.
5. Jangan menggabungkan semua selector `.content` ke satu file desktop/mobile. Klasifikasikan peran deklarasi terlebih dahulu.

## 4. Temuan bottom navigation

1. Struktur dan event navigasi dimiliki `MobileBottomNav.tsx`; item active menggunakan class `.active` dan `aria-current`.
2. Geometri dasar berada di `shell-layout.css`, termasuk fixed position, grid lima kolom, dan safe-area padding.
3. `shell-overrides.css` memuat override visual akhir dengan `!important` untuk state normal/active/icon. Ini harus tetap dipertimbangkan dalam urutan cascade.
4. Legacy `index.css` masih memuat aturan bottom navigation di beberapa lapisan UI mobile. Tidak boleh menghapus aturan berulang tanpa pemeriksaan computed style.
5. Navigasi bawah hanya tampil pada `max-width:600px`; pada 601–760px ia tidak tampil. Ini sesuai pemisahan navigasi tablet drawer dan mobile bottom navigation.
6. Safe-area bawah juga muncul pada padding content. Kedua aturan harus ditinjau bersama agar tidak terjadi konten tertutup atau ruang kosong ganda.
7. `mobile-more-layout.css` adalah pemilik halaman Menu Lainnya, bukan pemilik navigasi bawah global.

## 5. Keputusan

**Tidak ada CSS content frame atau bottom navigation yang dipindahkan pada batch ini.** Pemisahan yang aman memerlukan pemetaan lanjutan terhadap:
- aturan padding content lintas halaman;
- safe-area dan tinggi bottom navigation;
- aturan fixed/sticky dan stacking;
- visual state bottom navigation;
- page-owned rules yang hanya kebetulan memakai ancestor `.content`.

## 6. Peta kepemilikan target

| File | Tanggung jawab |
|---|---|
| `shell-layout.css` | Geometri dasar app frame dan bottom navigation |
| `mobile-layout.css` | Komposisi mobile global yang tidak spesifik halaman |
| `desktop-layout.css` | Komposisi desktop global yang tidak spesifik halaman |
| `shell-overrides.css` | Override shell akhir yang memang membutuhkan posisi cascade akhir |
| `mobile-more-layout.css` | Halaman Menu Lainnya |
| Stylesheet halaman | Aturan content descendants yang hanya berlaku pada halaman tertentu |
| `index.css` | Legacy sementara selama pemetaan dan ekstraksi aman |

## 7. Syarat sebelum ekstraksi

- Audit semua deklarasi `.content` dan `.mobile-bottom-nav` dengan konteks breakpoint dan urutan import.
- Pertahankan padding atas/bawah dan safe-area pada setiap viewport.
- Pastikan bottom navigation tidak menutupi tombol, tabel, atau konten terakhir.
- Pastikan active state dan navigasi setiap item tetap bekerja.
- Uji lebar 360px, 390px, 430px, 600px, 700px, 760px, 768px, 1024px, dan 1280px.

## 8. Hasil audit struktur layout tahap 1

Peta awal empat kelompok shell telah dicatat:
1. Sidebar/drawer.
2. Topbar/account popover.
3. Content frame.
4. Bottom navigation.

Kesimpulan: kepemilikan komponen sudah jelas, tetapi aturan layout masih tersebar dan beberapa kelompok masih terkait erat dengan legacy cascade. Belum ada dasar aman untuk ekstraksi shell besar tanpa visual regression check. Tahap berikutnya adalah membuat matriks selector-to-owner lintas semua stylesheet dan menandai aturan yang benar-benar dapat dipindahkan.
