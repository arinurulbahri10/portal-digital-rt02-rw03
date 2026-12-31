# Audit & Cleanup CSS — Buku Kas Post-Merge

Status: audit lanjutan dan cleanup terbatas; desain tetap FINAL APPROVED / DESIGN FREEZE.

## Baseline dan batasan

- Baseline: `18487c9a24f604f27ae56861b8eec940e46c0c02`
- Branch kerja: `chore/buku-kas-css-cleanup`
- Tidak mengubah `main`, database, Supabase, RLS, RPC, logika transaksi/keuangan, pencarian, filter, atau ekspor CSV.
- Tidak mengubah nilai visual aktif, token, urutan import, maupun struktur JSX/DOM.

## File yang diperiksa

- `src/main.tsx` — urutan import stylesheet.
- `src/index.css` — aturan legacy dan aturan lintas halaman yang menyentuh Buku Kas.
- `src/styles/cash-layout.css` — ringkasan saldo, form, detail transaksi, spacing dan responsive rules.
- `src/styles/cash-category-breakdown.css` — header dan rincian kategori.
- `src/styles/cash-ledger-redesign.css` — header Mutasi, ekspor, pencarian/filter, daftar transaksi.
- `src/components/CashManagementPage.tsx`
- `src/components/CashEntryForm.tsx`
- `src/components/CashCategoryBreakdown.tsx`
- `src/components/CashDetailModal.tsx`
- `src/components/SelectedCashDetailOverlay.tsx`
- `src/components/TransactionTypeIcon.tsx`

## Temuan dan keputusan

### Cleanup yang dilakukan

Di `cash-ledger-redesign.css` dihapus dua pengulangan deklarasi yang identik dan sudah didefinisikan di aturan dasar:

1. Pengulangan ukuran SVG tombol ekspor pada media query mobile (`flex-basis: 16px; width: 16px; height: 16px`). Aturan dasar sudah memberikan nilai yang sama.
2. Pengulangan `gap: 8px` pada `.cash-mobile-list` dalam media query mobile. Nilai dasar tetap 8px; deklarasi `margin-top: 0` tetap dipertahankan.

Kedua penghapusan hanya menghilangkan deklarasi identik; tidak mengubah nilai computed style pada breakpoint terkait.

### Aturan yang sengaja dipertahankan

- Override berulang di `cash-layout.css` untuk kartu saldo, tiga kartu ringkasan, tombol Catat Transaksi, form, dan detail transaksi. Nilai berbeda pada breakpoint atau blok akhir masih memengaruhi hasil akhir.
- Selector global di `index.css` yang mengatur font, tombol, panel, status, dan elemen form. Selector tersebut dapat memengaruhi halaman lain.
- Styling `CashSectionHeader` dan aturan responsif kategori/Mutasi.
- Semua media query dan token yang belum terbukti redundan secara komputasi.

### Kandidat legacy yang belum dihapus

Nama selector lama seperti `.cash-filter-toolbar`, `.cash-search-row`, `.cash-filter-toggle`, dan `.cash-filter-fields` masih muncul di `index.css`, sedangkan markup `CashManagementPage` saat ini memakai prefiks `cash-ledger-*`. Kandidat ini belum dihapus karena audit pencarian pemakaian seluruh repository dan class dinamis belum memberi bukti menyeluruh yang cukup. Selector generik yang beririsan dengan halaman lain juga tidak boleh dihapus hanya dari pemeriksaan satu komponen.

## Struktur komponen

- Header bersama `CashSectionHeader` dipakai untuk dua section; dipertahankan.
- Tidak ditemukan alasan yang cukup untuk mengubah JSX, wrapper, atau DOM.
- Handler pencarian, filter, ekspor CSV, dan detail transaksi tidak diubah.

## Validasi

- Perubahan CSS hanya berupa penghapusan deklarasi identik yang telah disebutkan.
- Build, quality checks, dan GitHub Pages Preview perlu dijalankan pada commit cleanup sebelum PR dinyatakan siap.
- Perbandingan visual final mobile/desktop tetap memerlukan pemeriksaan Preview terhadap baseline FINAL APPROVED.
- Tidak ada perubahan visual yang diniatkan; status identik secara visual belum boleh dinyatakan sebelum Preview tervalidasi.

## Persetujuan

PR cleanup harus tetap terbuka dan tidak boleh di-merge sebelum persetujuan eksplisit pengguna.
