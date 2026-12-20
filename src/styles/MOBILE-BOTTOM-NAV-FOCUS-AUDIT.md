# Audit & Ekstraksi Focus State Bottom Navigation

Status: tahap 4 — ekstraksi CSS terukur pada branch `refactor/ui-layout-architecture`.

## Ruang lingkup

Batch ini hanya memindahkan aturan keyboard focus untuk tombol navigasi bawah pada viewport mobile. Tidak ada perubahan pada markup React, state navigasi, label, ikon, ukuran tombol, warna, posisi, safe-area, atau perilaku klik.

## Bukti kepemilikan

- Markup navigasi berada pada `src/components/MobileBottomNav.tsx`, dengan root `.mobile-bottom-nav` dan tombol anak.
- `src/main.tsx` memuat `shell-overrides.css` tepat setelah `index.css`; file override memang menjadi pemilik aturan shell yang perlu berada setelah legacy stylesheet.
- `shell-overrides.css` sudah memiliki aturan state tombol bottom navigation.
- Aturan focus-visible mobile yang efektif sebelumnya berada dalam blok `@media (max-width: 600px)` pada `index.css`, dengan outline 2px solid `#3985ed` dan offset 1px.
- Ada aturan lebih awal yang menggabungkan `.mobile-bottom-nav button:focus-visible` dengan `.finance-shortcuts button:focus-visible` (outline 3px). Aturan bottom navigation tersebut sudah ditimpa oleh aturan 2px yang lebih akhir; aturan finance-shortcuts tetap dipertahankan.

## Perubahan

1. Menghapus selector bottom navigation dari aturan gabungan yang lebih awal, tanpa mengubah deklarasi `.finance-shortcuts button:focus-visible`.
2. Menghapus aturan focus-visible bottom navigation yang efektif dari `index.css`.
3. Menempatkan deklarasi yang sama persis — outline 2px solid `#3985ed`, offset 1px — di `shell-overrides.css` dalam media query mobile.
4. Mempertahankan media query, specificity selector, nilai deklarasi, dan posisi cascade setelah `index.css`.

## Pemeriksaan risiko

- Selector hanya menargetkan tombol di dalam `.mobile-bottom-nav`.
- Tidak menyentuh tombol shortcut dashboard atau focus state komponen lain.
- Tidak mengubah JSX/TSX, navigasi, role, autentikasi, Supabase, database, maupun RLS.
- Urutan import tidak diubah.
- Perubahan visual yang diharapkan: tidak ada; deklarasi efektif dipertahankan identik.

## Validasi yang masih diperlukan

- CI Build dan PWA Audit pada commit hasil batch ini.
- Preview GitHub Pages selesai dipublikasikan.
- Pemeriksaan visual keyboard focus pada viewport 360–600px, termasuk fokus tombol aktif dan nonaktif.
- Pemeriksaan safe-area dan bottom navigation pada perangkat mobile nyata.

## Keputusan tahap 4

Ekstraksi satu aturan shell kecil selesai secara statis. Ini belum menjadi klaim bahwa seluruh arsitektur UI atau seluruh layout mobile/desktop sudah selesai diaudit. Lanjutkan ke kelompok selector berikutnya hanya setelah CI dan pemeriksaan visual batch ini dinyatakan aman.
