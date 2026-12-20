# Audit Sidebar & Drawer — Tahap 1.2

Branch: `refactor/ui-layout-architecture`  
PR: #80 (Draft)  
Scope: sidebar desktop, drawer tablet, mobile navigation transition  
Audit type: source and cascade inspection; no visual changes

## 1. Struktur komponen yang terkonfirmasi

- `App.tsx` memiliki state `sidebarOpen`, conditional scrim, `SidebarShell`, `main-area`, dan `Topbar`.
- `SidebarShell.tsx` mengatur class `sidebar` dan conditional `sidebar-open`; tombol tutup memakai `mobile-close`.
- Tombol buka berada di `Topbar.tsx` sebagai `menu-toggle`.
- Scrim menutup sidebar melalui `setSidebarOpen(false)`.
- Navigasi bawah mobile dirender terpisah oleh `MobileBottomNav.tsx`.

## 2. Perilaku viewport yang ditemukan

| Viewport | Perilaku shell yang ditetapkan source |
|---|---|
| Desktop `>=761px` | Sidebar fixed di sisi kiri; main area memiliki offset sidebar. |
| Tablet kecil `601–760px` | Sidebar berubah menjadi drawer off-canvas; tombol menu dan scrim menjadi bagian interaksi drawer. |
| Mobile `<=600px` | Navigasi utama berpindah ke bottom navigation dan halaman Menu Lainnya. Legacy CSS memiliki aturan untuk menyembunyikan sidebar, scrim, dan menu toggle pada rentang ini. |
| Ponsel sangat kecil `<=380px` | Mengikuti pola mobile, dengan penyesuaian tambahan pada beberapa elemen konten. |

Catatan: batas 600px dan 760px memang memiliki fungsi berbeda. Jangan menyatukan breakpoint ini tanpa keputusan UX baru.

## 3. Temuan cascade sidebar

1. Aturan dasar sidebar sudah ada di `shell-layout.css`, tetapi `index.css` masih memiliki beberapa lapisan visual dan geometri sidebar.
2. Legacy CSS memuat aturan sidebar di sekitar baris 199, 512, 1175–1229, 4086–4094, 4127, dan 4346–4374 pada snapshot audit ini. Nomor baris dapat berubah setelah commit berikutnya.
3. Identitas visual sidebar (gradient, warna teks, active item, help card, logout) bercampur dengan deklarasi geometri dan breakpoint. Aturan visual ini tidak boleh dipindah ke file layout viewport hanya karena selector-nya berada di sidebar.
4. Aturan mobile menyembunyikan sidebar, scrim, dan menu toggle pada `max-width:600px`. Ini konsisten dengan struktur navigasi mobile terpisah yang memakai bottom navigation dan Menu Lainnya; jangan menghapusnya sebagai duplikasi.
5. Pada `max-width:760px`, shell awal menetapkan drawer off-canvas dengan `transform: translateX(-100%)` dan state `.sidebar-open` untuk menampilkannya. Override visual dan safe-area di legacy CSS harus tetap diperhitungkan.
6. `z-index`, `overflow-y`, safe-area top padding, lebar drawer, serta stacking scrim perlu diuji bersama. Mengubah satu properti tanpa memeriksa yang lain berisiko menutup drawer di belakang topbar atau mengubah posisi konten.
7. Kelas `.sidebar-open` tidak ditemukan sebagai selector literal di `index.css` snapshot; aturan state utamanya berada di `shell-layout.css`. Tidak boleh menambah aturan duplikat ke legacy stylesheet.

## 4. Keputusan

**Tidak ada CSS sidebar/drawer yang dipindahkan atau diubah pada batch ini.** Walaupun struktur komponen jelas, CSS masih mencampur:
- geometri desktop dan drawer;
- identitas visual sidebar;
- transisi/state drawer;
- safe-area dan stacking;
- transisi navigasi mobile ke bottom navigation.

Pemindahan parsial belum memiliki bukti kesetaraan cascade. Menahan ekstraksi saat ini adalah keputusan aman, bukan pekerjaan yang terlewat.

## 5. Peta kepemilikan yang dituju

| File | Tanggung jawab target |
|---|---|
| `shell-layout.css` | Geometri dasar shell dan state drawer yang benar-benar shared |
| `desktop-layout.css` | Penempatan sidebar desktop dan offset main area jika dapat dipisah tanpa mengubah cascade |
| `mobile-layout.css` | Komposisi mobile dan transisi navigasi viewport |
| `shell-overrides.css` | Hanya override shell yang harus tetap berada pada lapisan akhir karena urutan cascade |
| `design-tokens.css` / stylesheet visual bersama | Warna, radius, shadow, dan token visual; bukan aturan viewport |
| `index.css` | Legacy sementara, sampai setiap kelompok dipetakan dan dipindah dengan aman |

Peta ini adalah target tanggung jawab, bukan instruksi untuk memindahkan semua aturan sekarang.

## 6. Kriteria sebelum ekstraksi

- Semua deklarasi sidebar dan state terkait telah dikumpulkan, termasuk media query, pseudo-state, dan override akhir.
- Perilaku desktop, drawer 601–760px, dan navigasi mobile <=600px tetap sama.
- Tidak ada aturan visual yang dipindahkan ke layer layout.
- Import order dipertahankan.
- Build/audit lulus dan preview diuji pada 390px, 600px, 700px, 760px, 768px, 1024px, dan 1280px.

## 7. Langkah berikutnya

Lanjutkan ke kelompok **topbar dan account popover** setelah peta sidebar/drawer ini tercatat. Kelompok topbar harus diperiksa bersama stacking, overflow, dan anchor dropdown; jangan mengekstrak topbar terpisah dari popover.
