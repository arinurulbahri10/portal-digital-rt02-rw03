# Cross-Viewport Boundary Check — Tahap 8

Branch: `refactor/ui-layout-architecture`
PR: #80 (Draft)
Basis source: current branch head before this commit
Jenis pemeriksaan: perbandingan batas breakpoint lintas stylesheet aktif; bukan pengulangan inventaris selector tahap sebelumnya.

## Hasil pemeriksaan baru

Pemeriksaan ini membandingkan batas viewport yang dipakai bersama oleh `shell-layout.css`, `mobile-layout.css`, `desktop-layout.css`, dan `shell-overrides.css`.

| Rentang | Shell / navigasi | Komposisi halaman yang terkonfirmasi |
|---|---|---|
| <=600px | Drawer disembunyikan; bottom navigation aktif; override topbar mobile berlaku. | Mobile composition dari `mobile-layout.css`; halaman tertentu memiliki aturan tambahan di stylesheet pemiliknya. |
| 601–699px | Drawer masih berlaku sampai 760px; bottom navigation tidak aktif. | Aturan tablet/desktop tertentu mulai aktif pada 601px, termasuk ringkasan kategori kas dan penempatan modal rincian kas. |
| 700–760px | Drawer masih berlaku; bottom navigation tidak aktif. | Payment family picker mulai memakai penempatan tablet pada 700px. |
| 761–1100px | Sidebar desktop aktif; main area kembali memakai offset sidebar. | Finance dashboard desktop rules aktif mulai 761px; aturan khusus tablet berlaku sampai 1100px. |
| >=1101px | Sidebar desktop tetap aktif. | Grid analytics dan lower dashboard memakai komposisi desktop lebar. |

## Temuan lintas-file

1. Batas shell utama konsisten: drawer menggunakan `max-width:760px`, sementara shell desktop menggunakan `min-width:761px`.
2. Batas navigasi mobile konsisten pada 600px: bottom navigation dan override topbar/logout mobile dibatasi sampai 600px; rentang 601–760px memang tidak memakai bottom navigation.
3. Batas 601px dan 700px di `desktop-layout.css` adalah aturan komposisi komponen/halaman, bukan breakpoint shell global. Jangan menyamakan atau menaikkannya menjadi 761px.
4. `mobile-layout.css` juga memuat selector permukaan konten bersama di luar media query mobile. Aturan tersebut berlaku lintas viewport dan tidak boleh dipindah seluruh file ke lapisan mobile.
5. `shell-overrides.css` sengaja dimuat segera setelah legacy `index.css`; sedangkan `mobile-layout.css` dan `desktop-layout.css` berada pada posisi import yang berbeda untuk mempertahankan urutan cascade. Tidak ada alasan dari pemeriksaan ini untuk mengubah urutan import.
6. Ada beberapa selector yang sama atau berdekatan antar stylesheet, tetapi memiliki cakupan media dan tujuan berbeda. Kesamaan selector saja bukan bukti duplikasi yang aman dihapus.

## Keputusan tahap 8

- Peta batas lintas-file sudah dibandingkan dan konsistensi breakpoint shell utama terkonfirmasi secara statis.
- Tidak ditemukan dasar aman untuk menyatukan breakpoint 600px, 700px, 760px, dan 761px.
- Tidak ada CSS, JSX/TSX, nilai visual, perilaku, atau import order yang diubah pada tahap ini.
- Tidak ada pekerjaan audit tahap 1–7 yang diulang; dokumen ini hanya mencatat hubungan antar-file yang belum dirangkum sebelumnya.

## Gerbang verifikasi yang tersisa

Pemeriksaan source ini tidak membuktikan kesetaraan visual. Tahap final harus memeriksa preview pada lebar representatif 360/390/430px, 600px, 601/640/700/760px, 761/768/820px, 1024px, dan 1280/1440px. Pada rentang 601–760px, drawer terbuka/tertutup perlu diuji khusus. Pada <=600px, bottom navigation, safe-area, topbar, dan ruang bawah konten perlu diperiksa bersama.

Status visual: **belum diverifikasi**.
