# Spesifikasi UI — Form Pembayaran: Informasi Keluarga

**Status:** FINAL APPROVED  
**Tahap:** 2  
**PR:** [#128 — style(payment): refine family information section](https://github.com/arinurulbahri10/portal-digital-rt02-rw03/pull/128)  
**Merge commit:** `dbc93fdfaa417781de1f902ea8c888ffbac98153`  
**File implementasi:** `src/styles/payment-layout.css`

Dokumen ini menjadi acuan visual untuk area **Informasi Keluarga** pada Form Pembayaran. Perubahan selanjutnya tidak boleh mengubah area ini tanpa instruksi dan persetujuan eksplisit.

## Batasan implementasi
- Styling dibatasi pada selector turunan `.payment-information-section` dalam `src/styles/payment-layout.css`.
- Header Form Pembayaran tetap FINAL APPROVED dan tidak termasuk area perubahan.
- Design Token global, JSX/TSX, logika pembayaran, database, Supabase, RLS, dan bagian lain tidak diubah oleh PR #128.
- Jangan melakukan refactor atau cleanup yang berpotensi mengubah tampilan area ini.

## Nilai desain aktual pada CSS
Nilai berikut adalah deklarasi CSS setelah merge. Nilai token yang digunakan mengikuti definisi token global saat ini; fallback dicatat bila tersedia. Ini bukan hasil pengukuran computed style browser.

### Judul bagian dan ikon
| Properti | Nilai |
|---|---|
| Font family | `var(--portal-font-family)` (Plus Jakarta Sans) |
| Ukuran judul | `var(--portal-font-section-title, 16px)` |
| Ketebalan judul | `var(--portal-weight-heading, 750)` |
| Line height | `var(--portal-line-height-heading, 1.25)` |
| Gap ikon ke judul | 10px |
| Ukuran ikon | `var(--portal-icon-heading, 22px)` |
| Stroke ikon | `var(--portal-icon-stroke, 1.9)` |
| Warna ikon | `var(--portal-icon-heading-color, #0875df)` |

### Label dan pemilih keluarga
| Properti | Nilai |
|---|---|
| Gap label ke field | 6px |
| Warna label | `#193b76` |
| Ukuran label | `var(--portal-font-body, 13px)` |
| Ketebalan label | `var(--portal-weight-bold, 700)` |
| Line height label | `var(--portal-line-height-body, 1.5)` |
| Lebar picker | 100% |
| Minimum tinggi picker | `var(--portal-control-height-compact, 42px)` |
| Padding picker | 9px 12px |
| Border | 1px solid `var(--portal-border-control, #cbd5e1)` |
| Radius | `var(--portal-radius-control, 10px)` |
| Background normal | `#fbfdff` |
| Warna teks | `#172b4d` |
| Font picker | Plus Jakarta Sans |
| Ukuran teks picker | `var(--portal-font-body, 13px)` |
| Ketebalan teks picker | `var(--portal-weight-medium, 500)` |
| Line height picker | `var(--portal-line-height-body, 1.5)` |

### State keluarga terpilih
| Properti | Nilai |
|---|---|
| Background | `#f1f7ff` |
| Warna border | `#8db9ef` |

Teks nama keluarga menggunakan ukuran body 13px dan weight bold 700. Teks pendamping menggunakan ukuran caption 11px dan line-height caption token.

### Aksi “Lihat daftar”
| Properti | Nilai |
|---|---|
| Gap ikon dan teks | 4px |
| Ukuran teks | `var(--portal-font-body, 13px)` |
| Ketebalan | `var(--portal-weight-bold, 700)` |
| Ukuran ikon | `var(--portal-icon-action, 16px)` |

### Kartu Total Tagihan
| Properti | Nilai |
|---|---|
| Minimum tinggi | 42px |
| Tinggi | auto |
| Padding | 7px 10px |
| Gap internal | 2px |
| Border | none |
| Radius | `var(--portal-radius-control, 10px)` |
| Background | `#edf5ff` |
| Warna label | `#345477` |
| Ukuran label | `var(--portal-font-caption, 11px)` |
| Weight label | `var(--portal-weight-bold, 700)` |
| Warna nominal | `#174a99` |
| Ukuran nominal | `var(--portal-font-section-title, 16px)` |
| Weight nominal | `var(--portal-weight-heavy, 800)` |

### Keterangan nominal
| Properti | Nilai |
|---|---|
| Margin | 0 |
| Padding | 7px 10px |
| Radius | 8px |
| Background | `#eef5ff` |
| Warna teks | `#526b8c` |
| Ukuran teks | `var(--portal-font-caption, 11px)` |
| Weight | `var(--portal-weight-medium, 500)` |
| Line height | `var(--portal-line-height-caption, 1.4)` |

## Responsif
Pada breakpoint `max-width: 600px`:
- Gap judul tetap 10px.
- Ukuran judul mengikuti section-title token (fallback 16px).
- Picker mempertahankan minimum tinggi 42px dan padding 9px 12px.

## Kriteria perlindungan FINAL APPROVED
Jangan mengubah typography, ukuran ikon, stroke, warna, padding, gap, tinggi, border, radius, background, state terpilih, selector, maupun susunan visual pada area Informasi Keluarga. Perubahan di Tahap 3 harus dibatasi pada area Pilihan Tagihan dan tidak boleh memengaruhi Header atau Informasi Keluarga.

## Catatan validasi merge
- GitHub Actions **Validate Portal Build**: success.
- Pemeriksaan kompatibilitas template Excel dan billing/payment integrity: success.
- GitHub Pages preview workflow build dan deploy: success.
- Diff PR hanya menyentuh `src/styles/payment-layout.css` (111 additions, 0 deletions).
- `src/styles/design-tokens.css` dan `src/components/PaymentEntryPanel.tsx` tidak berubah dalam PR.
