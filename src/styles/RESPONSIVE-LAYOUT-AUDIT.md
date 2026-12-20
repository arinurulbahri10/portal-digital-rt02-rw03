# Responsive Layout Audit — Tahap 1

Tanggal audit: 20 Desember 2026  
Branch: `refactor/ui-layout-architecture`  
PR: #80 (Draft, belum di-merge)  
Head yang diperiksa sebelum catatan ini: `3a25f771ba66f432e1092d79fe1a48695f01f677`

## Tujuan dan batasan

Audit ini memetakan batas viewport, kepemilikan layout shell, dan ketergantungan cascade sebelum ada pemindahan CSS berikutnya. Tidak ada deklarasi CSS, breakpoint, komponen React, warna, tipografi, perilaku, database, Supabase, atau RLS yang diubah pada tahap pencatatan ini.

## Peta breakpoint shell

| Rentang viewport | Peran layout yang teramati | Catatan |
|---|---|---|
| `<= 380px` | Ponsel sangat kecil | Ada penyesuaian tambahan untuk padding konten, topbar, dan navigasi bawah. Ini lapisan kompakt, bukan layout terpisah. |
| `381–600px` | Mobile utama | Bottom navigation aktif; sidebar menjadi drawer; topbar dan konten memakai komposisi mobile. |
| `601–760px` | Tablet kecil / layar transisi | Sidebar masih memakai perilaku drawer karena aturan shell menggunakan batas `max-width:760px`; bottom navigation tidak aktif setelah 600px. Area ini harus diuji khusus karena berada di antara pola navigasi mobile dan desktop. |
| `761–1100px` | Tablet lebar / desktop kompak | Sidebar desktop aktif; ada penyesuaian padding konten dan beberapa grid/stat-card. |
| `>= 1101px` | Desktop lebar | Komposisi dashboard dan grid tertentu memakai kolom desktop penuh. |

## Temuan terverifikasi dari stylesheet aktif

- `src/main.tsx` memuat stylesheet fondasi, shell, legacy, override shell, shared Design System, viewport layers, dan page-owned layers. Urutan import saat ini harus dipertahankan selama audit cascade.
- `shell-layout.css` menyediakan geometri awal sidebar, main area, topbar, content, drawer, scrim, dan bottom navigation.
- `shell-overrides.css` berisi override akhir untuk state warna navigasi bawah, stacking topbar mobile, dan tombol logout mobile.
- `mobile-layout.css` mengatur komposisi umum pada `max-width:600px` dan beberapa aturan halaman yang memang mobile-specific.
- `desktop-layout.css` saat ini hanya memuat kelompok komposisi tertentu (dashboard keuangan, pemilih keluarga pembayaran, ringkasan kas kategori, dan penempatan modal rincian kas). File ini belum menjadi pemilik menyeluruh layout desktop.
- `src/index.css` yang diperiksa pada head ini berukuran sekitar 306 KB dan 7.945 baris. Ditemukan 40 blok `@media`; 40 blok memuat selector shell yang ditelusuri (sebagian blok memuat lebih dari satu selector target). Angka ini adalah snapshot head audit ini dan menggantikan angka baseline historis pada catatan awal.
- Selector shell utama masih muncul berulang di legacy CSS: `.app-shell`, `.sidebar`, `.sidebar-open`, `.scrim`, `.main-area`, `.topbar`, `.content`, dan `.mobile-bottom-nav`.
- Aturan `.content` bercampur dengan komposisi halaman dan safe-area. Aturan `.topbar` terkait dengan stacking, overflow, dan anchor popover akun. Keduanya tidak aman dipindahkan sebagai satu blok tunggal tanpa audit seluruh override.
- Rentang 601–760px adalah area transisi yang perlu menjadi prioritas uji visual: drawer masih berlaku, tetapi bottom navigation sudah tidak berlaku.

## Peta kepemilikan yang dipakai untuk tahap berikutnya

| Area | Pemilik struktur React | Kepemilikan CSS yang dituju |
|---|---|---|
| App frame, scrim, main area, content | `App.tsx` | Shell shared + viewport composition |
| Sidebar dan drawer | `SidebarShell.tsx` | Shell desktop/mobile, dengan state drawer tetap utuh |
| Topbar dan account popover | `Topbar.tsx` | Shared header + viewport composition; popover/stacking harus ditinjau bersama |
| Bottom navigation | `MobileBottomNav.tsx` | Mobile shell |
| Menu Lainnya | `MobileMoreMenu.tsx` | Page-owned mobile layout, bukan desktop shell |

## Urutan pengerjaan yang disepakati

1. Selesaikan peta breakpoint dan kepemilikan shell (dokumen ini).
2. Audit cascade per kelompok shell: sidebar/drawer, topbar/account popover, content frame, lalu bottom navigation.
3. Tandai deklarasi sebagai shared visual primitive, desktop composition, mobile composition, atau page-specific.
4. Ekstrak satu kelompok lengkap hanya jika semua deklarasi dan override terkait dapat dipindah dengan urutan cascade setara.
5. Jalankan audit stylesheet dan build pada setiap batch.
6. Lakukan pemeriksaan visual pada lebar representatif: 360/390/430px, 600px, 700/760px, 768/820px, 1024px, dan 1280/1440px. Build hijau tidak menggantikan pemeriksaan visual.

## Keputusan tahap ini

**Belum ada ekstraksi CSS baru.** Peta breakpoint dan area risiko sudah dicatat. Langkah berikutnya adalah audit cascade terarah pada kelompok sidebar/drawer, bukan mengulang inventaris seluruh selector shell yang sudah tercatat di `ARCHITECTURE.md`.

## Batasan verifikasi

Pemeriksaan ini bersifat statis terhadap source dan urutan stylesheet. Kesetaraan visual belum dapat dinyatakan sebelum preview dibandingkan pada ukuran layar yang disebutkan di atas.
