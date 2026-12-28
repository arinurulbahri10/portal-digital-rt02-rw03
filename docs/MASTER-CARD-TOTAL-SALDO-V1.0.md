# MASTER CARD TOTAL SALDO DASHBOARD — V1.0

**Status:** FINAL DESIGN FREEZE  
**Tanggal penetapan:** 28 Desember 2026  
**Repository:** `arinurulbahri10/portal-digital-rt02-rw03`  
**Riwayat implementasi:** PR [#140](https://github.com/arinurulbahri10/portal-digital-rt02-rw03/pull/140)  
**Merge commit:** [`54299da6fded8350b7024805aa22d7d5f5e23a79`](https://github.com/arinurulbahri10/portal-digital-rt02-rw03/commit/54299da6fded8350b7024805aa22d7d5f5e23a79)

Dokumen ini menetapkan spesifikasi visual Kartu Total Saldo Kas Dashboard berdasarkan implementasi yang telah di-merge ke branch `main` melalui PR #140 dan telah divalidasi secara visual.

---

## 1. Cakupan dan sumber implementasi

Kartu Total Saldo memiliki dua presentasi responsif yang saat ini diimplementasikan secara terpisah:

| Mode | Komponen | Selector utama |
|---|---|---|
| Mobile (hingga 760 px) | `src/components/MobileFinanceSummary.tsx` | `.finance-mobile-dashboard .finance-balance-card` |
| Desktop (mulai 761 px) | `src/components/DashboardStats.tsx` | `.finance-desktop-dashboard > .stats-grid > .stat-card:first-child` |

Halaman yang mengatur pemilihan presentasi adalah `src/components/DashboardPage.tsx`. Pada viewport mobile, Dashboard merender `MobileFinanceSummary`; pada desktop, Dashboard merender `DashboardStats`.

Stylesheet utama: `src/styles/dashboard.css`  
Fondasi tipografi: `src/styles/typography.css`  
Referensi token bersama: `src/styles/design-tokens.css`  
Formatter nominal yang dipakai: `src/utils/format.ts` melalui fungsi `money(balance)`.

**Catatan cakupan:** nilai detail mobile di bawah merupakan spesifikasi visual yang disetujui pada Tahap 1. Presentasi desktop adalah implementasi terpisah dan didokumentasikan sebagai pasangan responsif; jangan menganggap nilai visual mobile otomatis berlaku pada desktop.

## 2. Struktur komponen

### 2.1 Mobile

Urutan struktur visual:

1. `section.finance-balance-card` sebagai permukaan kartu.
2. `div.finance-balance-top` sebagai baris header.
   - `div.finance-balance-title` berisi ikon Wallet kecil dan teks “Total saldo kas”.
   - `span.finance-live-pill` menampilkan status koneksi/sinkronisasi.
3. Elemen `strong` menampilkan nominal dari `money(balance)`.
4. Elemen `small` menampilkan keterangan “Saldo awal + pemasukan − pengeluaran”.
5. SVG `.finance-balance-corner-ornament` menjadi aksen dekoratif sudut kanan bawah.

Ilustrasi dompet besar `WalletCards` / `.finance-wallet-ornament` telah dihapus pada PR #140. Ikon Wallet kecil pada judul tetap dipertahankan.

### 2.2 Desktop

Kartu Total Saldo merupakan kartu pertama pada `.stats-grid` yang dirender oleh `DashboardStats`:

- Label “Total Saldo Kas” dan ikon Wallet.
- Nominal saldo.
- Keterangan “Saldo awal + pemasukan − pengeluaran”.

Desktop tidak menggunakan status pill mobile maupun SVG aksen sudut mobile.

## 3. Spesifikasi visual final — Mobile

Breakpoint mobile yang digunakan oleh komposisi Dashboard adalah viewport maksimum **760 px**. Aturan khusus kartu yang dirinci pada bagian ini berlaku pada viewport maksimum **600 px**.

### 3.1 Permukaan kartu

| Properti | Nilai final |
|---|---|
| Minimum height | `184px` |
| Padding | `18px 20px 19px` |
| Border radius | `22px` |
| Border | `0` |
| Outline | `0` |
| Shadow | `0 12px 25px rgba(30, 58, 138, .2)` |
| Overflow | `hidden` |
| Positioning | `relative` |
| Isolation | `isolate` |
| Box sizing | `border-box` |

Background memakai linear gradient:

```css
linear-gradient(118deg, #0878e9 0%, #0755ba 55%, #082f78 100%)
```

Tidak ada border atau outline yang terlihat mengelilingi kartu. Shadow luar tetap digunakan untuk menjaga kedalaman visual.

### 3.2 Header dan judul

| Properti | Nilai final |
|---|---|
| Layout header | Flex, align-items center |
| Justification | Space-between |
| Gap header | `10px` |
| Minimum height header | `56px` |
| Font family | `var(--portal-font-family)` |
| Font judul | `15px` |
| Font weight | `800` |
| Line-height | `1.25` |
| Warna | `#FFFFFF` |

Font family diwariskan dari deklarasi kartu yang menggunakan `var(--portal-font-family)`, yaitu token Plus Jakarta Sans dengan fallback sistem.

### 3.3 Ikon Wallet kecil

| Properti | Nilai final |
|---|---|
| Ikon | Lucide `Wallet` |
| Container | `40 × 40px` |
| Border radius | `12px` |
| Background | `#1688F5` |
| Warna ikon | `#FFFFFF` |
| Ukuran SVG | `24 × 24px` |
| Stroke width | `2.2` |
| Shadow ikon | Tidak ada |

Ikon ini merupakan bagian dari judul dan wajib dipertahankan. Penghapusan ilustrasi dompet besar tidak boleh menghapus ikon kecil ini.

### 3.4 Status sinkronisasi

Status ditampilkan dalam pill di sisi kanan header.

| Properti | Nilai final |
|---|---|
| Display | Inline-flex |
| Align items | Center |
| Gap | `6px` |
| Padding | `7px 10px` |
| Border radius | `999px` |
| Font size | `9px` |
| Line-height | `1.1` |
| Font weight | `750` |
| Warna teks | `#FFFFFF` |
| Background | `rgba(255,255,255,.13)` |
| Border | `1px solid rgba(255,255,255,.2)` |
| Flex | Tidak menyusut (`flex: none`) |

Indikator status berukuran 7 × 7 px. Warna indikator mengikuti status aplikasi: hijau untuk tersinkron, kuning untuk proses sinkronisasi, dan merah muda-merah untuk tidak tersinkron. Status dan perilakunya tetap dikendalikan oleh logika aplikasi.

### 3.5 Nominal utama Total Saldo

Selector final: `.finance-mobile-dashboard .finance-balance-card > strong`.

| Properti | Nilai final |
|---|---|
| Font family | Plus Jakarta Sans melalui `--portal-font-family` pada kartu |
| Font size | `clamp(28px, 8.7vw, 36px)` |
| Rentang hasil | Minimum 28 px, maksimum 36 px |
| Font weight | `800` |
| Line-height | `1.12` |
| Letter spacing | `-0.9px` |
| Warna | `#FFFFFF` |
| Font variant | `tabular-nums lining-nums` |
| Width | `100%` |
| Max-width | `100%` |
| White-space | `normal` |
| Overflow wrapping | `anywhere` |
| Margin | `12px 0 6px` |

Nominal memakai angka tabular agar lebar digit konsisten. Ukuran responsif mengikuti lebar viewport hingga maksimum 36 px.

**Aturan anti-overflow:** pertahankan `width: 100%`, `max-width: 100%`, `white-space: normal`, dan `overflow-wrap: anywhere`. Jangan mengembalikan `white-space: nowrap` atau lebar berbasis konten tanpa uji regresi pada nominal yang lebih panjang.

Warna putih `#FFFFFF` dipakai untuk kontras yang kuat terhadap gradasi biru gelap kartu.

### 3.6 Keterangan saldo

Teks: “Saldo awal + pemasukan − pengeluaran”.

| Properti | Nilai final |
|---|---|
| Font family | Diwariskan dari kartu |
| Font size | `10px` |
| Line-height | `1.4` |
| Warna | `#E1EFFF` |
| Max-width | `78%` |
| Display | `block` |

### 3.7 Aksen sudut

Aksen sudut kanan bawah berasal dari SVG `.finance-balance-corner-ornament`, bukan ilustrasi dompet.

| Properti | Nilai final |
|---|---|
| Position | Absolute |
| Right / bottom | `0 / 0` |
| Width / height | `88 × 62px` |
| Fill path | `#1688F5` |
| Pointer events | None |
| Z-index | `1` |

Pada viewport maksimum 380 px, ukuran SVG menjadi `78 × 55px`. Elemen header, nominal, dan keterangan berada di atas aksen dekoratif.

## 4. Spesifikasi presentasi Desktop

Presentasi desktop mulai digunakan pada viewport **761 px** dan diimplementasikan oleh `DashboardStats`, bukan oleh `MobileFinanceSummary`.

| Properti | Nilai stylesheet desktop |
|---|---|
| Minimum height kartu | `142px` pada aturan desktop refinement |
| Padding | `19px 20px` |
| Border radius | `15px` |
| Background | `linear-gradient(125deg, #173f78 0%, #2467bd 100%)` |
| Border color | `#2467bd` |
| Shadow | `0 7px 17px rgba(28, 83, 153, .15)` |
| Font family | Plus Jakarta Sans melalui fondasi tipografi global |
| Label | `12px`, weight `700` pada aturan desktop refinement |
| Icon container | `36 × 36px` pada aturan desktop refinement |
| Ikon Wallet | `18px` |
| Nominal | `clamp(21px, 1.85vw, 28px)` |
| Nominal line-height | `1.25` |
| Nominal letter spacing | `-0.65px` |
| Nominal wrapping | `overflow-wrap: anywhere` |
| Keterangan | `11px` pada aturan desktop refinement |

Desktop menggunakan kartu pertama pada grid empat kolom. Pada lebar 761–1100 px, grid berubah menjadi dua kolom. Pada viewport maksimum 760 px, komposisi desktop disembunyikan dan presentasi mobile digunakan.

Spesifikasi desktop di atas mendokumentasikan pasangan responsif yang ada di main; detail visual mobile pada Bagian 3 tetap menjadi acuan utama hasil persetujuan Tahap 1.

## 5. Design System dan token

Token font yang digunakan:

| Token | Nilai |
|---|---|
| `--portal-font-family` | `"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` |
| `--portal-weight-heavy` | `800` |

Ukuran dan nilai spesifik kartu diatur oleh selector lokal pada `dashboard.css` dan `typography.css`; tidak ada token global baru yang dibuat untuk PR #140. Warna gradasi, radius, shadow, dan ornamen kartu merupakan nilai lokal komponen, bukan perubahan token global.

## 6. Ketentuan FINAL DESIGN FREEZE

Mulai penetapan dokumen ini:

1. Struktur dan tampilan visual Master Card Total Saldo Dashboard V1.0 menjadi standar resmi.
2. Dilarang mengubah struktur JSX, susunan elemen, ukuran, warna, gradasi, tipografi, spacing, radius, shadow, ikon, status pill, maupun aksen visual tanpa persetujuan eksplisit pemilik proyek.
3. Perubahan CSS global, Design System, token, stylesheet bersama, atau shared component wajib diperiksa dampaknya terhadap Master Card.
4. Setiap perubahan yang berpotensi memengaruhi kartu wajib disertai regression check pada breakpoint mobile dan desktop.
5. Jika kartu digunakan kembali, implementasi harus mengikuti spesifikasi V1.0 sesuai mode responsifnya.
6. Ilustrasi dompet besar tidak boleh ditambahkan kembali tanpa persetujuan eksplisit.
7. Ikon Wallet kecil pada judul tetap menjadi bagian desain.
8. Fungsi, perhitungan saldo, formatter nominal, sumber data, loading, dan status sinkronisasi mengikuti aturan bisnis aplikasi yang berlaku. Dokumen ini tidak mengubah logika tersebut.
9. Perubahan bisnis atau aksesibilitas yang diperlukan tidak otomatis mengizinkan perubahan visual; dampak visual harus ditinjau dan disetujui secara terpisah.

### Regression checklist

- [ ] Mobile ≤ 380 px: nominal panjang tidak terpotong atau keluar kartu.
- [ ] Mobile 381–600 px: ukuran nominal, header, status, dan keterangan tetap seimbang.
- [ ] Mobile 601–760 px: komposisi mobile tetap tampil dengan benar.
- [ ] Desktop 761–1100 px: kartu pertama grid tetap sesuai aturan desktop.
- [ ] Desktop > 1100 px: kartu tetap proporsional pada grid empat kolom.
- [ ] Border/outline mobile tidak muncul kembali.
- [ ] Shadow, radius, dan gradasi mobile tetap sesuai.
- [ ] Ikon Wallet kecil tetap ada dan ilustrasi dompet besar tidak muncul kembali.
- [ ] Status loading, tersinkron, dan offline tetap terbaca.
- [ ] Nominal tetap berasal dari formatter dan sumber data yang sama.
- [ ] Kartu Pemasukan/Pengeluaran serta komponen Dashboard lain tidak terdampak.

## 7. Riwayat perubahan

| Referensi | Keterangan |
|---|---|
| PR #140 | Penyempurnaan visual Tahap 1 Kartu Total Saldo |
| Merge commit | `54299da6fded8350b7024805aa22d7d5f5e23a79` |
| Tanggal merge | 28 Desember 2026 |
| File aplikasi yang berubah pada PR | `src/components/MobileFinanceSummary.tsx`, `src/styles/dashboard.css` |
| Hasil validasi | Build dan GitHub Pages preview berhasil; tampilan mobile divalidasi oleh pemilik proyek |

## 8. Batas perubahan dokumentasi

Dokumen ini hanya menetapkan spesifikasi dan aturan pemeliharaan. Penambahan dokumen tidak mengubah komponen aplikasi, CSS, Design System, token global, fungsi, perhitungan saldo, sumber data, atau status sinkronisasi.

---

**Penetapan:** MASTER CARD TOTAL SALDO DASHBOARD — V1.0  
**Status:** FINAL DESIGN FREEZE  
**Efektif:** 28 Desember 2026
