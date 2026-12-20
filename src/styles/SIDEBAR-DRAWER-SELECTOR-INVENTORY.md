# Inventaris Selector Sidebar & Drawer — Tahap 6

Branch: `refactor/ui-layout-architecture`
PR: #80 (Draft)
Audit: selector inventory dan klasifikasi deklarasi legacy.

## Sumber markup

- `src/components/SidebarShell.tsx`: `.sidebar`, conditional `.sidebar-open`, `.side-brand`, `.small-mark`, `.mobile-close`.
- `src/components/Topbar.tsx`: `.menu-toggle`.
- Komposisi `.scrim` dan state sidebar berada pada app shell; harus dipertahankan bersama state buka/tutup drawer.

## Inventaris selector di `src/index.css`

Nomor baris berikut mengacu pada snapshot sebelum commit dokumen ini dan dapat bergeser.

| Area | Lokasi | Isi dan klasifikasi |
|---|---:|---|
| Sidebar visual awal | 199–210 | Lebar/padding, brand, caption, nav, active state, help card. Campuran visual dan geometri. |
| Warna border sidebar | 512 | Override visual kecil, masih bergantung pada deklarasi dasar. |
| Sidebar identity refresh | 1174–1230 | Gradient, shadow, warna, active state, scroll, padding desktop/mobile, safe-area. Kelompok visual + responsif yang saling terkait. |
| Tablet/mobile safe-area | 4085–4097 | z-index, padding top safe-area, background, brand border, ukuran item. Berada dalam media query mobile yang juga memuat aturan halaman lain. |
| Mobile-only hide | 4124–4127 | Menyembunyikan sidebar, scrim, menu toggle pada max-width 600px. |
| Sidebar final visual | 4345–4373 | Warna/brand/nav/help/logout dan margin sidebar-bottom; final override legacy. |
| Mobile shell final | 4458–4466 | Menyembunyikan sidebar/scrim/menu toggle serta mengatur main-area, topbar, content. Tidak boleh dipindah sebagai satu kelompok karena memuat beberapa pemilik. |

## Temuan penting

1. Deklarasi `.sidebar` tersebar dalam beberapa lapisan dan memiliki konflik yang disengaja untuk mempertahankan tampilan akhir.
2. `.sidebar-open` tidak ditemukan sebagai selector literal di legacy `index.css`; state transform berada di `shell-layout.css`. Class tersebut dibentuk oleh React berdasarkan state `open` di `SidebarShell.tsx`.
3. `.scrim` dan `.menu-toggle` terkait dengan interaksi drawer pada tablet, tetapi disembunyikan pada mobile <=600px karena navigasi utama berpindah ke bottom navigation dan Menu Lainnya.
4. Ada dua aturan hide untuk `.sidebar, .scrim, .menu-toggle`: satu pada `@media(max-width:600px)` dan satu pada `@media screen and (max-width:600px)`. Kondisi media keduanya tidak identik untuk semua media; jangan hapus salah satunya hanya karena deklarasi display tampak sama.
5. Sidebar memiliki scroll internal dan safe-area top padding. Perubahan tinggi topbar atau posisi drawer dapat memengaruhi posisi brand dan area yang bisa digulir.
6. Warna/gradient/active state sidebar bukan tanggung jawab stylesheet viewport. Aturan tersebut harus tetap dipisahkan secara konseptual dari geometri layout.
7. Aturan `.content` dan `.topbar` dalam media query yang sama tidak otomatis menjadi bagian kepemilikan sidebar; jangan pindahkan seluruh blok media query sekaligus.

## Keputusan tahap 6

Tidak ada selector dihapus atau dipindahkan. Inventaris ini memperjelas bahwa kelompok sidebar belum dapat diekstrak secara aman sebagai satu blok karena:
- beberapa aturan mencampur visual dan geometri;
- ada override lintas breakpoint;
- hide state berulang memiliki konteks media berbeda;
- aturan mobile shell bercampur dengan content frame dan topbar.

## Kandidat pekerjaan berikutnya

Lanjutkan audit `scrim` dan drawer interaction secara terpisah: periksa markup pemanggil, stacking context, klik untuk menutup, tombol close, body scroll, dan perilaku pada lebar 601–760px. Jangan mengubah state atau event handler dalam pekerjaan arsitektur CSS.

## Validasi

Tahap ini hanya mengubah dokumentasi. Build, PWA audit, dan preview CI tetap wajib dijalankan pada commit dokumen ini. Pemeriksaan visual drawer masih harus dilakukan pada 601px, 640px, 700px, dan 760px; pengujian mobile <=600px tetap diperlukan untuk memastikan drawer tersembunyi.
