# Audit Topbar & Account Popover — Tahap 1.3

Branch: `refactor/ui-layout-architecture`  
PR: #80 (Draft)  
Scope: topbar desktop/mobile, account menu, logout, dropdown anchor  
Audit type: source and cascade inspection; no visual changes

## 1. Struktur komponen

- `Topbar.tsx` merender `.topbar`, `.mobile-brand`, `.topbar-left`, `.menu-toggle`, `.topbar-right`, status database, refresh, `.account-menu-wrap`, `.user-chip`, `.account-dropdown`, dan `.topbar-logout`.
- Account menu state dan aksi berada di `App.tsx`; komponen Topbar menerima callback untuk toggle, navigasi, dan sign out.
- Styling popover berada di `src/styles/account-layout.css`, bukan hanya di legacy `index.css`.

## 2. Perilaku responsif dari source

| Viewport | Perilaku yang teramati |
|---|---|
| Desktop `>=761px` | Topbar horizontal dengan title kiri dan status/refresh/account di kanan. Tombol logout terpisah dapat ditampilkan. |
| Tablet kecil `601–760px` | Topbar tetap menjadi header utama; beberapa aturan ukuran dan gap berubah. Tidak ada bukti bahwa seluruh account popover disederhanakan seperti mobile. |
| Mobile `<=600px` | Brand mobile menggantikan area title/menu; tombol menu sidebar dan tombol logout topbar disembunyikan; kontrol kanan disederhanakan dan avatar menjadi pemicu account popover. |
| Ponsel kecil `<=380px` | Beberapa gap dan ukuran kontrol dikompakkan lebih lanjut. |

## 3. Temuan cascade dan ketergantungan

1. Selector `.topbar` muncul dalam beberapa lapisan legacy: aturan dasar, sticky header, header berwarna/gradient, header mobile, lapisan akhir mobile, serta override posisi/overflow. Nilai height, padding, background, position, z-index, dan ornament pseudo-element berubah sepanjang cascade.
2. `.topbar-left` dan `.topbar-right` memiliki aturan display/gap yang berubah menurut breakpoint. Pada mobile, `.topbar-left` dapat disembunyikan karena `.mobile-brand` menjadi identitas header.
3. `.menu-toggle` disembunyikan pada mobile karena pola navigasi mobile memakai bottom navigation/Menu Lainnya. Jangan menganggapnya sebagai tombol yang hilang secara tidak sengaja tanpa memeriksa mode viewport.
4. `.account-menu-wrap`, `.user-chip`, dan `.account-dropdown` memiliki kepemilikan utama di `account-layout.css`. File ini memiliki beberapa lapisan aturan popover, termasuk perubahan posisi dari fixed ke absolute pada mobile agar dropdown terikat ke avatar.
5. `.topbar`, `.topbar-right`, dan `.account-menu-wrap` harus mempertahankan `overflow: visible` serta stacking context yang sesuai agar dropdown tidak terpotong. Z-index header, anchor, dan popover juga saling terkait.
6. Legacy `index.css` masih berisi styling topbar, sementara `shell-overrides.css` menambahkan override stacking mobile. Karena itu, memindahkan `.topbar` tanpa mempertahankan import order dan hubungan dengan `account-layout.css` berisiko memutus dropdown.
7. `.account-dropdown` tidak didefinisikan secara lengkap di `index.css`; sumber utama komposisi popover adalah `account-layout.css`. Jangan menduplikasi selector popover ke stylesheet shell.
8. Logout mempunyai beberapa konteks: tombol topbar desktop, aksi logout di account dropdown, dan tombol di Menu Lainnya. Styling-nya tidak boleh disatukan hanya karena semua menjalankan aksi sign out.

## 4. Keputusan

**Tidak ada CSS topbar/account popover yang dipindahkan atau diubah pada batch ini.** Kepemilikan komponen dan file sumber sudah dipetakan, tetapi cascade header masih bercampur dengan visual identity, mobile brand, account popover, dan lapisan akhir.

Pemilik target:
- `shell-layout.css`: geometri dasar header yang benar-benar shared.
- `desktop-layout.css` / `mobile-layout.css`: hanya komposisi viewport yang dapat dipisahkan secara lengkap.
- `account-layout.css`: anchor, ukuran, state, dan komposisi popover akun.
- `shell-overrides.css`: override akhir yang diperlukan untuk stacking/cascade.
- `index.css`: legacy sementara, sampai semua kelompok aman dipetakan.

## 5. Syarat sebelum ekstraksi

- Uji topbar dan dropdown pada 390px, 600px, 700px, 760px, 768px, 1024px, dan 1280px.
- Pastikan dropdown tidak terpotong oleh overflow atau berada di belakang elemen lain.
- Pastikan tombol akun tetap bisa dibuka/ditutup dan navigasi/logout tetap bekerja.
- Pertahankan urutan import CSS.
- Jangan mengubah teks, warna, ukuran, atau perilaku header sebagai bagian dari refactor arsitektur.

## 6. Langkah audit berikutnya

Lanjutkan ke **content frame dan bottom navigation**. Content frame harus dipisahkan dari aturan halaman; bottom navigation perlu ditinjau bersama safe-area dan padding bawah konten.
