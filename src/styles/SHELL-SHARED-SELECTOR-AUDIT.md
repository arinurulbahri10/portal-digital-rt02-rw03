# Audit Selector Shell & Shared Primitives

Status: tahap 3 — audit statis selector dan markup. Branch `refactor/ui-layout-architecture`.
Basis pemeriksaan: `src/main.tsx`, `src/components/SidebarShell.tsx`, `src/components/Topbar.tsx`, `src/styles/shell-layout.css`, `src/styles/shell-overrides.css`, `src/styles/design-tokens.css`, `src/styles/typography.css`, `src/styles/icons.css`, serta selector shell yang terdeteksi di `src/index.css`.

## 1. Pemetaan markup aktual

| Elemen / class | Sumber markup | Catatan kepemilikan |
|---|---|---|
| `.sidebar`, `.sidebar-open`, `.side-brand`, `.small-mark`, `.mobile-close` | `SidebarShell.tsx` | Sidebar state class bersifat dinamis; jangan menghapus state selector. |
| `.topbar`, `.topbar-left`, `.topbar-title`, `.menu-toggle`, `.topbar-right` | `Topbar.tsx` | Topbar mengandung kontrol responsive, status database, refresh, dan account menu. |
| `.account-menu-wrap`, `.user-chip`, `.avatar`, `.account-dropdown`, `.account-dropdown-logout` | `Topbar.tsx` | Account popover merupakan komponen shell lintas halaman. |
| `.topbar-logout` | `Topbar.tsx` | Aksi logout desktop terpisah dari logout dalam dropdown dan Menu Lainnya. |
| `.app-shell`, `.main-area`, `.content` | App composition | Elemen pembungkus utama; aturan content juga dipakai banyak halaman. |
| `.mobile-bottom-nav` | `MobileBottomNav` component | Navigasi fixed, safe-area, dan active state memiliki banyak override legacy. |

## 2. Temuan konflik / overlap dari `index.css`

Pencarian selector literal menemukan beberapa kelompok shell yang masih didefinisikan ulang berulang kali dalam legacy stylesheet:

- `.app-shell`, `.sidebar`, `.main-area`, `.topbar`, `.topbar h1`, `.topbar-right`, dan `.content` memiliki beberapa blok deklarasi pada bagian awal, tengah, dan akhir file.
- `.mobile-bottom-nav` dan tombolnya memiliki banyak definisi, termasuk warna, ukuran, safe-area, active state, dan focus-visible.
- `.nav-item` memiliki aturan visual berbeda yang ditimpa oleh blok shell lanjutan.
- `.sidebar` memiliki state dan style berbeda untuk breakpoint; terdapat aturan eksplisit untuk menyembunyikan sidebar/scrim/menu-toggle pada mode mobile tertentu.
- `.topbar` mengalami beberapa variasi tinggi, stacking, padding, dan komposisi mobile. `shell-overrides.css` juga sengaja memberi late override untuk stacking.
- `.content` digunakan sebagai shell container sekaligus ancestor bagi banyak selector halaman (`:has()` dan descendant selectors). Tidak aman memindahkan semua aturan `.content` sebagai satu kelompok shell.

Rentang baris yang terdeteksi sebagai titik inspeksi pada snapshot audit:
- 198–222: base shell styling.
- 256–288: mobile shell adjustments.
- 1155–1229: shell/sidebar mobile and desktop state styling.
- 3678–3758: shell/topbar/content refinements.
- 4030–4127: mobile bottom navigation, focus, and compact layout.
- 4345–4482: additional shell theme and responsive composition.
- 4504–4585: later shell/topbar/content overrides.
- 4747–4858: bottom nav and topbar responsive refinements.
- 5025–5132: further bottom nav and topbar mobile overrides.
- 5205–5215: later bottom navigation state.
- 6621–6626: final bottom navigation color/state override.

Nomor baris di atas adalah locator audit, bukan pernyataan bahwa seluruh blok hanya berisi shell. Beberapa rentang bercampur dengan selector halaman.

## 3. Shared Design System: batas aman

| File | Temuan | Keputusan |
|---|---|---|
| `design-tokens.css` | Berisi custom properties `--portal-*` dan tidak mengatur struktur layout. | Pertahankan sebagai satu sumber token. |
| `typography.css` | Global font pada `html, body, #root`, form control inheritance, finance-specific typography, dan master page heading. | Pertahankan global typography dan master heading; finance typography jangan dipindah ke file global tanpa keputusan page ownership. |
| `icons.css` | Skala umum `svg.lucide`, kelompok ikon per konteks, master heading icon, dan transaction type icon termasuk responsive sizes. | Tetap sebagai shared icon system; jangan gabungkan semua ikon ke selector universal karena konteks ukuran berbeda. |

## 4. Risiko cascade yang wajib dipertahankan

1. Urutan import `main.tsx` merupakan bagian dari perilaku visual. `shell-layout.css` datang sebelum `index.css`, sedangkan `shell-overrides.css` datang sesudahnya.
2. Banyak aturan legacy memakai specificity tinggi, `!important`, pseudo-state, media query, dan selector `:has()`. Pemindahan ke file baru dapat mengubah hasil walau deklarasinya sama.
3. Breakpoint shell tidak tunggal: aturan 760px, 600px, 380px, serta media query lain berinteraksi.
4. Bottom navigation terhubung dengan safe-area dan padding bawah `.content`; keduanya harus diuji sebagai satu perilaku.
5. Logout desktop, account dropdown, dan Menu Lainnya merupakan tiga lokasi UI berbeda; jangan disatukan hanya karena fungsi aksinya sama.

## 5. Keputusan tahap 3

- Markup aktual untuk sidebar dan topbar sudah dicocokkan dengan class selector utama.
- Ditemukan banyak definisi shell yang tumpang tindih dalam `index.css`; ini menegaskan bahwa file tersebut masih legacy/mixed.
- Shared token, typography, dan icon system memiliki batas kepemilikan yang dapat dipertahankan.
- **Tidak ada deklarasi CSS yang diubah atau dipindahkan pada tahap ini.** Ini keputusan sengaja: duplikasi deklarasi tidak cukup menjadi bukti bahwa deklarasi aman dihapus.
- Tidak ada perubahan JSX/TSX, state, navigasi, logout, database, atau RLS.

## 6. Gerbang sebelum ekstraksi berikutnya

Sebelum memindahkan satu kelompok CSS shell dari `index.css`, perlu dibuat snapshot deklarasi lengkap per selector, dibandingkan dengan semua definisi yang ada di file shell terpisah, lalu diuji pada 360, 390, 430, 600, 700, 760, 768, 1024, 1280, dan 1440px. Perlu pula pemeriksaan visual untuk sidebar open/closed, account dropdown, logout, topbar, bottom nav, dan safe-area.

**Rekomendasi batch berikutnya:** audit dan ekstraksi hanya satu kelompok kecil dengan kepemilikan jelas (misalnya aturan focus-visible bottom navigation), bukan memindahkan seluruh shell sekaligus. Jika tidak ada preview visual pembanding, pertahankan aturan tersebut di legacy layer sampai verifikasi tersedia.
