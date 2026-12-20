# Audit Interaksi Drawer & Scrim — Tahap 7

Branch: `refactor/ui-layout-architecture`
PR: #80 (Draft)
Jenis: audit hubungan markup, state, event, dan CSS; tanpa perubahan perilaku.

## Struktur dan state

- State `sidebarOpen` dikelola di `App.tsx`.
- `SidebarShell` menerima `open` dan `onClose`; class `.sidebar-open` ditambahkan ketika state bernilai true.
- Scrim hanya dirender ketika `sidebarOpen` bernilai true.
- Tombol `.menu-toggle` di `Topbar` memanggil `setSidebarOpen(true)`.
- Tombol `.mobile-close` di `SidebarShell` memanggil callback `onClose`.
- Klik scrim memanggil `setSidebarOpen(false)`.
- Klik item navigasi sidebar memperbarui halaman aktif dan menutup drawer.
- Navigasi bottom mobile adalah komponen terpisah dan tidak bergantung pada drawer state.

## Kontrak perilaku

| Aksi | Hasil state yang diharapkan |
|---|---|
| Klik tombol menu pada rentang drawer | `sidebarOpen = true` |
| Klik tombol tutup di sidebar | `sidebarOpen = false` |
| Klik scrim di luar drawer | `sidebarOpen = false` |
| Memilih item sidebar | Halaman aktif berubah dan drawer tertutup |
| Lebar <=600px | Sidebar, scrim, dan menu toggle disembunyikan oleh aturan mobile; bottom navigation menjadi navigasi utama |
| Lebar >=761px | Sidebar tampil sebagai navigasi desktop; drawer state tidak menjadi pola navigasi utama |

## Temuan CSS dan risiko

1. `shell-layout.css` menyediakan transform off-canvas pada <=760px, state `.sidebar-open`, scrim fixed, serta z-index awal.
2. `index.css` menambahkan lapisan z-index, safe-area top padding, warna sidebar, overflow-y, dan aturan hide pada <=600px.
3. Scrim memiliki z-index di bawah sidebar; urutan ini harus dipertahankan agar klik area luar tetap tersedia dan sidebar tampil di atas overlay.
4. Sidebar menggunakan `overflow-y:auto` dan `overscroll-behavior:contain`; jangan mengubah overflow menjadi hidden ketika merapikan shell.
5. Tidak ditemukan handler untuk menutup drawer melalui tombol Escape pada potongan komponen yang diaudit. Ini dicatat sebagai temuan perilaku, bukan diubah dalam pekerjaan refactor CSS karena akan menjadi perubahan UX/logic di luar cakupan.
6. Audit source belum membuktikan perilaku sentuh, focus management, atau body scroll pada perangkat nyata.

## Keputusan

Tidak ada perubahan JSX/TSX, state, event handler, atau CSS pada tahap 7. Pemisahan visual dan geometri tetap ditahan karena drawer bergantung pada stacking, safe-area, overflow, dan breakpoint yang sama.

## Pemeriksaan visual yang wajib

- 601px, 640px, 700px, 760px: drawer tertutup dan terbuka, scrim, tombol close, scroll sidebar, dan area konten.
- 761px, 1024px, 1280px: sidebar desktop tetap terlihat dan main area tidak tertutup.
- 390px dan 600px: sidebar/scrim/menu toggle tidak muncul; bottom navigation tetap berfungsi.
- Uji klik scrim, tombol close, dan navigasi sidebar setelah preview dipublikasikan.

## Status tahap 7

Audit source dan perilaku yang terhubung dengan state selesai. Belum ada klaim visual regression pass. Temuan tombol Escape dicatat untuk keputusan UX terpisah dan tidak ditambahkan diam-diam dalam refactor arsitektur.
