# UI Layout Architecture

## Objective

Maintain one shared visual Design System while isolating desktop and mobile layout rules. This document records the migration contract for the UI architecture refactor.

## Baseline

- Base branch: `main`
- Baseline commit: `361cc808a21fddf43a0889bf766586fc08a71b64`
- Primary legacy stylesheet: `src/index.css` (583,279 bytes at baseline)
- Existing shared stylesheets:
  - `src/styles/design-tokens.css`
  - `src/styles/typography.css`
  - `src/styles/icons.css`
- Existing page stylesheets:
  - `src/styles/dashboard.css`
  - `src/styles/billing-period-form.css`
- Current CSS entry points are imported from `src/main.tsx`. The shared foundation loads before `src/index.css`; the remaining shared and page styles load afterward.

## Target ownership

### Shared Design System

Owns visual primitives and tokens that must remain consistent on every viewport:
- color and semantic color tokens
- font family and typography scale
- icon scale and stroke rules
- shared button primitives
- shared card primitives
- shared borders, radii, and elevation tokens

### Desktop layout

Owns desktop-only composition:
- desktop navigation and shell geometry
- desktop content width and spacing
- desktop card grids and dimensions
- desktop table presentation
- desktop-specific page composition

### Mobile layout

Owns phone-specific composition:
- mobile navigation and shell geometry
- mobile content padding and spacing
- mobile card grids and dimensions
- responsive table-to-card presentation
- mobile-specific page composition and safe-area handling

### Page styles

Own only page-specific structures and behavior. Page styles may use shared Design System tokens and may provide separate desktop/mobile composition where needed, but must not redefine global visual primitives.

## Migration safety rules

1. Preserve the approved current appearance unless a separately approved visual change is required.
2. Do not delete or archive a selector until its static and dynamic usage has been checked across TSX/JSX, conditional class construction, pseudo states, and viewport variants.
3. Do not change application logic, data flow, authentication, Supabase, database, RLS, or production configuration.
4. Keep CSS cascade and import-order behavior explicit. Do not reorder imports without before/after visual validation.
5. Move rules in small, reviewable batches. A moved rule must have one clear owner.
6. Keep a rollback path until the new owner is verified in desktop, tablet, and mobile previews.
7. Do not merge any PR without Bahri's explicit approval.

## Planned stages

1. Inventory selectors, media queries, imports, component usage, and cascade dependencies.
2. Establish shared Design System ownership without changing rendered appearance.
3. Isolate desktop and mobile layout ownership.
4. Migrate legacy rules incrementally after usage verification.
5. Validate build and compare representative pages at phone, tablet, and desktop widths.

## Initial audit notes

- `src/index.css` remains the dominant source of layout and responsive rules.
- Existing design tokens, typography, and icon styles are already separated, but are not yet the complete source of truth for all shared primitives.
- `src/styles/typography.css` contains both shared heading rules and viewport-specific composition adjustments; these need classification before moving.
- `src/styles/icons.css` contains shared icon rules as well as viewport-specific sizing adjustments; these need classification before moving.
- The legacy stylesheet includes many mobile-specific card/table/navigation rules and desktop defaults. These must be mapped before extraction.
- Existing `src/styles/README.md` documents the legacy CSS safety requirement and must remain consistent with this architecture.

## Completion criteria

- Shared visual primitives have one documented owner.
- Desktop and mobile layout rules can be adjusted independently.
- No unverified legacy selector is deleted.
- Existing approved UI remains visually equivalent.
- Build passes and representative viewport checks are recorded in the PR.


## Audit tahap 1 — baseline dan ekstraksi aman

Baseline branch saat audit:
- `src/index.css`: sekitar 583 KB, 15.671 baris, 284 media queries, dan sekitar 628 token class unik yang terdeteksi secara tekstual.
- `src/App.tsx` beserta 14 file source lain diperiksa untuk referensi class. Sebanyak 541 token class memiliki kecocokan tekstual pada source; token yang tidak cocok belum boleh dianggap tidak terpakai karena class dinamis, selector berbasis elemen/atribut, dan markup komponen perlu pemeriksaan lanjutan.
- Stylesheet yang sudah terpisah: design tokens, typography, icons, dashboard, dan billing-period-form.
- Typography masih memuat beberapa aturan lintas viewport dan aturan komposisi komponen; belum aman dipindahkan massal ke Design System.
- Icons sudah menjadi lapisan bersama, tetapi masih mempunyai satu blok media query. Pemisahan ukuran ikon bersama dan override layout perlu dilakukan setelah audit cascade.
- Tidak ditemukan selector block yang identik antara `index.css` dan `dashboard.css` atau `billing-period-form.css` dari pemeriksaan tekstual awal. Typography memiliki beberapa selector overlap yang perlu dipertahankan/ditinjau; kesamaan selector saja bukan bukti duplikasi karena deklarasinya dapat saling melengkapi atau menimpa.

### Perubahan aman pertama
Aturan global yang tidak bergantung pada ukuran layar dipindahkan apa adanya dari bagian paling atas `index.css` ke `src/styles/foundation.css`. File foundation diimpor tepat sebelum `index.css`, sehingga aturan global tetap berada pada posisi cascade awal dan deklarasi lanjutan di legacy stylesheet masih dapat menimpanya. Tidak ada selector halaman, media query, nilai visual, komponen React, atau logika aplikasi yang diubah.

### Pengamanan migrasi
- Jangan hapus class hanya karena pencarian literal tidak menemukannya.
- Jangan pindahkan aturan typography/icon yang memiliki media query sebelum memisahkan token visual dari komposisi layout.
- Setiap perpindahan CSS harus mempertahankan deklarasi, specificity, urutan import, dan breakpoint.
- Audit lanjutan wajib memeriksa class dinamis dan selector yang dipakai oleh komponen terpisah.


## Audit tahap 2 — pemisahan mobile layout

- Aturan umum untuk posisi awal konten dan jarak heading pada viewport hingga 600px dipindahkan dari `typography.css` ke `mobile-layout.css` tanpa mengubah deklarasi.
- Import `mobile-layout.css` ditempatkan tepat setelah `typography.css` agar urutan relatif terhadap ikon dan stylesheet halaman tetap sama.
- Aturan mobile yang spesifik untuk billing tabs, toolbar keluarga, dan halaman Menu Lainnya tetap berada di stylesheet asal; aturan tersebut belum dipindahkan karena memerlukan pemetaan kepemilikan halaman dan pengecekan cascade tersendiri.
- Belum ada aturan desktop yang dipindahkan. Aturan desktop yang ada masih perlu diidentifikasi dari legacy CSS sebelum membuat pemisahan yang aman.


## Audit tahap 3 — pemetaan desktop layout

Pemeriksaan lanjutan pada `src/index.css` menemukan:
- 284 blok media query secara keseluruhan.
- 39 blok media query yang memuat kondisi `min-width`; rentangnya mencakup desktop, tablet lebar, serta breakpoint menengah, jadi tidak semuanya murni desktop.
- Aturan desktop tersebar di beberapa bagian file dan mencakup shell/navigation, login, dashboard keuangan, data keluarga, billing, pembayaran, buku kas, laporan, dan modal/picker.
- Banyak blok berisi komposisi halaman yang spesifik, sementara sejumlah aturan dashboard memiliki beberapa lapisan override pada breakpoint yang sama. Memindahkan blok-blok tersebut sekaligus akan mengubah posisi relatifnya terhadap aturan legacy lain dan berisiko mengubah cascade.

### Keputusan migrasi tahap 3

- Belum ada blok desktop dari `index.css` yang dipindahkan. Ini disengaja: audit menemukan banyak aturan yang saling terkait dan belum ada kelompok lintas-halaman yang bisa dipindahkan tanpa mengubah urutan cascade.
- Aturan yang hanya mengatur satu halaman (misalnya dashboard, billing, keluarga, atau buku kas) tetap dianggap kandidat stylesheet halaman, bukan otomatis dimasukkan ke file desktop global.
- Aturan shell desktop seperti sidebar, topbar, dan area konten harus dipetakan terhadap seluruh override dan aturan mobile yang menimpanya sebelum ekstraksi.
- Tidak dibuat duplikasi aturan sebagai jalan pintas. `desktop-layout.css` baru akan ditambahkan saat ada satu kelompok aturan yang jelas kepemilikannya dan dapat dipindahkan dengan urutan cascade yang terbukti setara.

### Langkah audit berikutnya

1. Petakan selector shell desktop terhadap seluruh deklarasi dan override di `index.css`.
2. Cocokkan selector tersebut dengan referensi statis/dinamis pada komponen React.
3. Pilih satu kelompok kecil yang tidak bercampur dengan aturan halaman dan pertahankan posisi cascade-nya.
4. Validasi build serta tampilan desktop, tablet, dan mobile sebelum menganggap ekstraksi selesai.


### Pemetaan komponen shell desktop/mobile

Pemeriksaan komponen React mengonfirmasi pemilik struktur layout utama:
- `src/components/SidebarShell.tsx`: struktur sidebar dan state class `sidebar-open`.
- `src/components/Topbar.tsx`: header/topbar, tombol buka sidebar, status database, menu akun, dan tombol keluar.
- `src/components/MobileBottomNav.tsx`: navigasi bawah khusus mobile.
- `src/components/MobileMoreMenu.tsx`: isi halaman Menu Lainnya dan tombol keluar pada halaman tersebut.
- `src/App.tsx`: app shell, scrim, area konten, serta pengaturan state buka/tutup sidebar.

Implikasi: aturan shell desktop dan mobile memang memiliki komponen React yang jelas, tetapi CSS-nya masih tersebar. Tahap pemindahan selanjutnya harus memetakan seluruh selector milik komponen-komponen ini (termasuk state, pseudo-state, dan override breakpoint), bukan hanya mengambil aturan `min-width` yang tampak cocok.


## Audit tahap 4 — pemetaan selector shell dan cascade

### Struktur React yang dikonfirmasi
- `App.tsx` merender `.app-shell`, conditional `.scrim`, `SidebarShell`, `main.main-area`, `Topbar`, area `.content`, dan `MobileBottomNav`.
- `SidebarShell.tsx` memiliki `.sidebar`, `.side-brand`, `.brand-mark.small-mark`, tombol `.mobile-close`, dan children navigasi.
- Navigasi sidebar (caption, `.nav-item`, `.sidebar-bottom`, `.help-card`, `.logout`) dirender langsung dari `App.tsx`.
- `Topbar.tsx` memiliki `.topbar`, `.mobile-brand`, `.topbar-left`, `.menu-toggle`, `.topbar-title`, `.topbar-right`, status database, tombol refresh, `.account-menu-wrap`, `.topbar-logout`, dan dropdown akun.
- `MobileBottomNav.tsx` memiliki `.mobile-bottom-nav` dan tombol item navigasi.
- `MobileMoreMenu.tsx` memiliki `.mobile-more-page`, group/grid/item/icon/copy, logout, dan modal fitur segera hadir.

### Temuan cascade
- Aturan shell awal dan responsive berada di beberapa lapisan dalam `index.css`, termasuk aturan dasar, breakpoint 760px/600px/380px, lapisan visual app-like, dan lapisan final mobile framework.
- `.sidebar`, `.main-area`, `.topbar`, `.content`, dan `.mobile-bottom-nav` masing-masing mempunyai deklarasi atau override di lebih dari satu bagian stylesheet. Karena itu, memindahkan satu blok media query saja tidak akan memindahkan kepemilikan layout secara utuh.
- `.mobile-bottom-nav` memiliki definisi dasar tersembunyi, aturan tampil pada mobile, styling ulang pada lapisan visual app-like, dan penguatan pada lapisan final mobile framework.
- `.mobile-more-page` dan turunannya juga tersebar: definisi dasar/menu di blok MOBILE MORE MENU, lalu override pada lapisan visual app-like dan final mobile framework.
- `.sidebar` dan `.scrim` disembunyikan pada mobile di lebih dari satu lapisan. Pengulangan ini merupakan bagian dari cascade historis; belum boleh dihapus sebagai duplikasi tanpa validasi computed style dan seluruh breakpoint.
- `.topbar` memiliki aturan mobile berlapis untuk tinggi, posisi sticky, overflow, dan anchor dropdown akun. Urutan tersebut memengaruhi perilaku menu akun, sehingga tidak aman dipindahkan secara parsial.
- Aturan `.content` bercampur dengan layout halaman dan safe-area/bottom navigation. Aturan umum heading yang sudah diekstrak tetap menjadi satu-satunya bagian yang dipisahkan pada tahap ini.

### Keputusan tahap 4
Belum ada CSS shell tambahan yang dipindahkan. Audit menemukan kepemilikan komponen yang jelas, tetapi deklarasi visual/layout masih tersebar dan saling menimpa. Tidak ditemukan satu blok lengkap yang aman dipindahkan tanpa terlebih dahulu mengelompokkan seluruh deklarasi per selector dan mempertahankan urutan cascade.

### Urutan kerja berikutnya
1. Inventarisasi semua deklarasi shell per selector, termasuk aturan dasar, media query, pseudo-state, dan override akhir.
2. Tandai setiap deklarasi sebagai shared primitive, desktop composition, mobile composition, atau page-specific.
3. Susun urutan import target yang mempertahankan posisi cascade lama; jangan membuat salinan selector sebagai pengganti migrasi.
4. Baru pindahkan satu kelompok selector lengkap pada satu batch kecil setelah ada bukti kesetaraan urutan dan cakupan breakpoint.
5. Jalankan build; pemeriksaan visual tetap ditunda sampai pengguna siap.


## Audit tahap 5 — inventaris deklarasi shell per selector

Baseline inventaris: branch `refactor/ui-layout-architecture`, commit `732c981ca6e4080c7d62620781e79932378fac03`, `src/index.css` blob `50f8a2f7f6c2567aab5d9f907e45a66fcb603d15` (15.669 baris). Nomor baris di bawah merujuk tepat ke blob tersebut; perubahan berikutnya dapat menggesernya.

### Peta lokasi deklarasi

| Kelompok selector | Lokasi deklarasi di `index.css` | Klasifikasi awal |
|---|---:|---|
| `.app-shell` | 8, 204, 518, 5706, 6644, 6820, 7139, 12129–12147, 12341, 12351 | shared shell + mobile composition + state validation |
| `.scrim` | 9, 11, 6156, 6764 | mobile shell interaction |
| `.sidebar`, `.sidebar-open` | 8, 11, 27, 205, 211, 215, 275–276, 526, 1671–1721, 6114–6122, 6156, 6645–6669, 6764 | desktop shell, mobile drawer/state, visual skin |
| `.main-area` | 9, 11, 27, 217, 282, 1651, 5710, 6674, 6765, 6824, 7139, 12342, 12352 | shared shell + viewport geometry |
| `.topbar` | 9–11, 27, 141–143, 218–227, 283, 298, 519, 1116, 1144, 1194, 1205, 1232, 1652–1664, 3489, 5716–5782, 6675–6682, 6766–6770, 6831–6867, 7140–7179, 7381–7459, 12153–12157, 12328–12457 | shared header, mobile header composition, dropdown anchoring |
| `.content` | 9–11, 27, 48, 88, 228, 278, 284, 298, 328, 348, 359, 405, 3170, 3211, 3230, 3726–3779, 5786, 6097–6232, 6400, 6683, 6771, 6901, 7131, 7186, 7242–7460, 7863–8171, 8801, 11576–11767, 11955–12006, 12355, 13027–13376, 13722–13788, 15510 | content frame mixed with page-specific layout and mobile safe-area |
| `.mobile-bottom-nav` | 82–87, 262, 294, 320–321, 346–347, 351–352, 402, 554–556, 1182, 1228, 1234, 6058–6090, 6146, 6746–6752, 6786, 7063–7133, 7353–7369, 7533–7543, 11559–11564, 11817–11836 | mobile navigation structure and successive visual/responsive overrides |
| `.mobile-more-page` | 6154–6157, 6787, 7117, 11249 | mobile page composition |
| `.mobile-close` | 9, 11, 1691 | mobile drawer control |
| `.nav-item` | 8, 212–214, 277, 523–525, 1144, 1205, 1697–1699, 6122, 6658, 6667–6668 | sidebar navigation primitive + theme/state |
| `.sidebar-bottom`, `.help-card`, `.logout` | 8, 215–216, 1704–1716, 6669–6673 | sidebar footer group + visual skin |
| `.account-menu-wrap`, `.topbar-logout` | 141–143, 227, 1144, 1205, 5782, 6770, 12260–12330, 12383 | topbar account controls; mobile anchoring is coupled to header overflow/position |

### Pengelompokan dan keputusan

1. **Shared shell primitives:** `.app-shell`, `.main-area`, `.topbar`, `.content`, `.sidebar`, `.scrim`. Base geometry and semantic ownership are shared, but viewport declarations must remain in the corresponding layout layer.
2. **Desktop composition:** sidebar fixed geometry, main offset, desktop topbar/content padding, desktop navigation spacing. Existing declarations are mixed with global visual skins and later overrides; not yet safe to move as a partial block.
3. **Mobile composition:** drawer transform and scrim, bottom navigation, mobile header, content safe-area padding, Menu Lainnya, and account popover positioning. Several declarations are coupled through `.topbar` overflow/position and `.account-menu-wrap`; they must migrate together or preserve exact cascade order.
4. **Page-specific / interaction state:** `.content` descendants, validation state under `.app-shell form.validation-attempted`, and page-level mobile overrides are not shell primitives and must stay with their page/feature owner.
5. **Visual skin:** sidebar and topbar color/gradient, shadows, active navigation, and surface treatments are visual Design System concerns. They must not be moved into desktop/mobile layout files merely because they appear inside responsive sections.

### Risiko cascade yang dikonfirmasi

- The same shell selectors recur in early baseline rules, a unified fintech layer, later sticky-header/sidebar identity layers, app-like/mobile framework layers, reference-alignment layers, and final account-menu fixes.
- `.topbar` cannot be extracted independently from its mobile account popover rules: overflow, positioning, stacking context, and anchor placement are interdependent.
- `.content` is too broad for a shell-only move because it also scopes page-specific selectors and many mobile page refinements.
- `.sidebar` base geometry, open/closed transform, visual theme, and footer/navigation descendants are separate concerns despite sharing the same component.
- Repeated declarations are not automatically redundant. No selector was deleted, consolidated, or reordered in this audit.

### Hasil tahap 5

- Inventaris lokasi dan klasifikasi awal telah dibuat untuk semua selector shell utama.
- Belum ada CSS dipindahkan pada tahap ini; tidak ada perubahan tampilan yang disengaja.
- Langkah aman berikutnya bukan mengulang audit selector. Lanjutkan dengan memilih **satu kelompok kecil yang lengkap dan terisolasi**, dimulai dari mobile drawer state (selector `.sidebar-open` + `.scrim`) atau mobile navigation, lalu periksa seluruh deklarasi terkait, urutan import, dan pemakaian komponen sebelum memindahkannya.
- Jika suatu kelompok masih bergantung pada aturan visual atau aturan halaman yang bercampur, tandai sebagai belum aman dan lanjut ke kelompok lain; jangan membuat duplikasi atau mengubah nilai visual.


### Pemeriksaan kandidat awal — drawer sidebar dan scrim

Pemeriksaan referensi aktual menemukan:
- `App.tsx` tetap mengelola state `sidebarOpen`, merender `.scrim` secara kondisional, dan meneruskan state ke `SidebarShell`.
- `SidebarShell.tsx` menambahkan class `.sidebar-open` saat state terbuka.
- Pada lebar 601–760px, aturan awal masih membuka drawer melalui `.sidebar-open` dan menampilkan `.scrim`.
- Pada lebar hingga 600px, dua lapisan legacy berbeda (sekitar baris 6156 dan 6764) memaksa `.sidebar`, `.scrim`, dan `.menu-toggle` menjadi `display:none!important`. Halaman Menu Lainnya menjadi navigasi mobile yang digunakan pada rentang tersebut.
- Karena perilaku berubah menurut breakpoint dan selector terkait berada di blok responsive besar yang juga memuat aturan lain, kelompok ini belum aman dipindahkan atau dibersihkan sebagai satu unit. State/markup tidak dihapus.

**Keputusan:** drawer bukan kandidat ekstraksi pertama. Lanjutkan audit pada kelompok mobile navigation yang benar-benar aktif, lalu pisahkan hanya jika semua override dan selector turunannya dapat dipindahkan bersama dengan urutan cascade yang sama.


## Audit tahap 6 — navigasi bawah mobile aktif

### Struktur komponen yang dicocokkan
`MobileBottomNav.tsx` merender satu `nav.mobile-bottom-nav` dengan lima tombol: Dashboard, Data Keluarga, Iuran & Tagihan, Pembayaran, dan Lainnya. State aktif disampaikan melalui class `.active` dan `aria-current`; aksi navigasi tetap ditangani oleh callback `onNavigate`. Tidak ada perubahan pada komponen atau perilaku navigasi.

### Lapisan CSS yang ditemukan
- **Fondasi/visibility:** definisi tersembunyi pada baris 82; tampil sebagai fixed five-column navigation pada mobile di baris 84–87.
- **Shared visual refinement:** warna permukaan, border, shadow, transisi, active/pressed state, dan safe-area di sekitar baris 262, 294, 320–321, 346–352, 402, dan 554–556.
- **Page/mobile typography refinements:** ukuran label pada baris 1182, 1228, dan 1234.
- **Mobile framework and accessibility:** komposisi navigasi, ukuran tombol/icon, focus-visible, dan safe-area di sekitar baris 6058–6090, 6146, 6746–6752, dan 6786.
- **Reference-specific composition:** posisi, tinggi, warna, active state, serta breakpoint layar sempit di sekitar baris 7063–7133, 7353–7369, dan 7533–7543.
- **Final visual overrides:** warna tombol dan active state pada sekitar baris 11559–11564 serta interaksi hover/active/focus dan ukuran icon pada 11817–11836.

### Keputusan tahap 6
Mobile bottom navigation merupakan satu komponen aktif, tetapi deklarasi layout, token visual, page typography, accessibility, dan reference overrides tersebar di banyak lapisan. Memindahkan hanya blok layout awal akan membuat aturan akhir di `index.css` tetap menimpa file baru; memindahkan seluruh blok juga akan menarik aturan yang tidak murni layout. Karena itu, belum ada CSS yang dipindahkan atau diubah.

### Jalur migrasi berikutnya
Pisahkan terlebih dahulu kontrak **layout vs visual state** untuk navigasi bawah: visibility/position/grid/safe-area sebagai mobile composition; warna, border, shadow, active/hover/focus sebagai shared visual primitive; ukuran label/icon sebagai responsive typography. Ekstraksi baru dilakukan setelah urutan semua lapisan tersebut dapat dipertahankan. Audit ini tidak mengulang pemetaan komponen shell atau inventaris selector tahap 5.

## Audit tahap 7 — pemisahan billing form dari shared typography

- Pemeriksaan aktual menemukan bahwa bagian akhir `typography.css` memuat aturan khusus `#billing-types-anchor` (form Jenis Iuran), termasuk ukuran field, grid, action row, dan breakpoint 600px/360px.
- Aturan tersebut bukan typography global; sebagian besar mengatur struktur form dan komposisi halaman billing.
- Seluruh bagian mulai komentar `JENIS IURAN` sampai akhir file dipindahkan apa adanya ke `src/styles/billing-types.css`. Tidak ada deklarasi, selector, nilai, breakpoint, atau urutan internal yang diubah.
- Import `billing-types.css` ditempatkan tepat setelah `typography.css` dan sebelum `mobile-layout.css`. Dengan demikian, aturan hasil pemindahan tetap berada pada posisi cascade yang sama relatif terhadap stylesheet berikutnya.
- `typography.css` kini berakhir pada shared heading/first-content rules dan aturan dashboard typography; aturan billing form tidak lagi menjadi bagian dari shared typography.
- `src/styles/README.md` diperbarui untuk menjelaskan kepemilikan file dan urutan import.
- Tidak ada selector yang dihapus, tidak ada komponen React yang diubah, dan tidak ada perubahan pada database, Supabase, RLS, Auth, atau konfigurasi produksi.

### Validasi tahap 7

- Build wajib dijalankan pada commit terbaru setelah perubahan file dan import.
- Pengujian visual tetap ditunda sampai siap dilakukan; perubahan ini harus diperlakukan sebagai pemindahan struktur CSS, bukan perubahan desain.


## Audit tahap 8 — pemisahan mobile composition dari typography

- Aturan khusus viewport mobile yang sebelumnya berada setelah master heading di `typography.css` dipindahkan ke `mobile-layout.css`: toolbar Data Keluarga, tabs Iuran, rhythm halaman Menu Lainnya, dan margin heading Laporan.
- Aturan master first-content surfaces (radius/border untuk panel pertama di Data Keluarga, Pengaturan, Menu Lainnya, Iuran, dan Pembayaran) juga dipindahkan ke `mobile-layout.css`, termasuk override radius untuk viewport hingga 600px.
- Deklarasi selector, nilai, breakpoint, dan urutan internal dalam kelompok yang dipindahkan dipertahankan. Fondasi font, heading typography, dan dashboard text scale tetap di `typography.css`.
- `mobile-layout.css` sudah diimpor setelah `billing-types.css`. Kelompok yang dipindahkan tidak mengatur field form Jenis Iuran; selector first-content billing mengatur `.billing-active-period`, bukan form, sehingga tidak mengambil alih styling form.
- Tidak ada perubahan pada komponen React, perilaku aplikasi, warna, nilai token, atau breakpoint. Tidak ada selector yang dihapus.
- `src/styles/README.md` diperbarui untuk mencatat batas kepemilikan baru.

### Validasi tahap 8

- Commit perubahan CSS terbaru: `3f2a741743e469d0a87191d54733d187696a29cf`.
- Workflow build #615 dan preview #440 telah terpicu untuk commit tersebut; keduanya masih queued saat pemeriksaan terakhir.
- Pengujian visual lintas viewport tetap ditunda sesuai keputusan kerja; status build/deploy harus diperiksa kembali sebelum perubahan dinyatakan tervalidasi.


## Audit tahap 9 — kepemilikan token dan batas desktop layout

- Pemeriksaan seluruh `src/index.css` (582 KB) tidak menemukan deklarasi custom property bernama `--portal-*`. Token bersama yang digunakan stylesheet baru tetap memiliki satu tempat deklarasi, yaitu `design-tokens.css`.
- Tidak ada token yang dihapus atau nilainya diubah. Deklarasi warna/ukuran hard-coded di CSS legacy tidak diganti massal karena berpotensi mengubah tampilan dan memerlukan audit visual per komponen.
- Belum dibuat `desktop-layout.css`: aturan shell desktop, grid halaman, dan override responsif masih tersebar di legacy stylesheet dan saling menimpa. Memindahkan satu blok media query saja berisiko mengubah urutan cascade.
- README diperbaiki agar sesuai urutan import aktual: `foundation.css` sebelum `index.css`, lalu design-system styles sesudahnya. README juga menjelaskan alasan file desktop belum dibuat.
- Keputusan tahap ini: token ownership telah diperiksa; ekstraksi desktop ditunda sampai ditemukan satu kelompok selector desktop lengkap yang dapat dipindahkan tanpa menarik aturan halaman lain atau mengubah cascade.


## Audit tahap 10 — ekstraksi layout desktop dan mobile yang terisolasi

- Build dan preview pada commit `4078d89c043e167e42b22e85a3f7bcbb84ab776d` telah berhasil sebelum batch ini dimulai.
- `desktop-layout.css` kini juga memiliki komposisi tablet/desktop untuk payment-family picker, ringkasan kategori kas, dan penempatan modal detail transaksi kas. Deklarasi yang dipindahkan tidak diubah nilainya.
- `billing-period-layout.css` memegang aturan tablet/desktop workspace Periode Tagihan, terpisah dari struktur field form di `billing-period-form.css`.
- `mobile-layout.css` mendapat beberapa aturan komposisi mobile yang terisolasi untuk exception card, cash-detail backdrop, dan ikon brand login.
- `mobile-page-layout.css` menampung blok mobile terisolasi untuk exception page, settings form, Menu Lainnya, empty states, loading, category cash, payment batch, cancellation dialog, cash detail, dan cash mini stats. File ini diimpor terakhir agar urutan cascade akhir blok yang dipindahkan tetap terjaga.
- Tidak ada perubahan komponen React, alur aplikasi, warna, token, nilai spacing, breakpoint, database, Supabase, RLS, Auth, atau konfigurasi produksi.
- `index.css` tetap menyimpan aturan responsive yang bercampur dan belum aman dipindahkan. Penyelesaian migrasi memerlukan pemetaan overlap lintas selector dan file; tidak boleh dinyatakan selesai hanya karena file layout sudah dibuat. Build/preview untuk commit batch terbaru wajib diperiksa sebelum validasi arsitektur dilanjutkan.


## Audit tahap 11 — pemisahan application shell mobile dan desktop

- Dibuat `shell-layout.css` untuk aturan dasar struktur aplikasi: sidebar, topbar, main area, content frame, navigasi sidebar, serta breakpoint awal tablet/mobile dan desktop. File dimuat setelah `foundation.css` dan sebelum `index.css`, sehingga deklarasi legacy yang lebih akhir tetap dapat meng-override nilai dasar seperti sebelumnya.
- Aturan fondasi mobile bottom navigation dipindahkan ke `shell-layout.css`; aturan halaman yang bukan shell tetap berada di stylesheet pemiliknya.
- Dibuat `shell-overrides.css` untuk tiga kelompok override shell mobile yang sebelumnya berada di bagian akhir `index.css`: state visual bottom navigation, stacking topbar, dan tombol logout pada menu akun/menu lainnya. File dimuat tepat setelah `index.css`, mempertahankan urutan cascade akhir terhadap stylesheet desain berikutnya.
- `desktop-layout.css` tetap memegang komposisi dashboard dan layout desktop/tablet khusus halaman; `mobile-layout.css` dan `mobile-page-layout.css` tetap memegang komposisi mobile lintas halaman dan halaman tertentu.
- Tidak ada perubahan nilai CSS, warna, ukuran, spacing, breakpoint, JSX/TSX, perilaku navigasi, atau konfigurasi backend yang disengaja. Tidak ada perubahan database/Supabase/RLS/Auth.
- Belum semua override shell dipindahkan: selector yang masih bercampur dengan aturan halaman atau memiliki cascade silang tetap berada di `index.css`. Pemindahan lanjutan hanya dilakukan setelah selector lengkap dan urutan importnya dapat dibuktikan aman.
- Build dan preview untuk commit hasil tahap ini wajib diperiksa; pengujian visual lintas perangkat masih menunggu sesuai keputusan sebelumnya.



## Audit tahap 12 — pemisahan layout Login

- Seluruh rangkaian media query khusus halaman Login dipindahkan dari src/index.css ke src/styles/login-layout.css.
- Kelompok yang dipindahkan mencakup komposisi mobile, layar sempit, penyesuaian desktop dengan tinggi viewport terbatas, dan refinement akhir identitas mobile.
- 187 baris aturan dipindahkan tanpa mengubah deklarasi, breakpoint, atau urutan internal.
- login-layout.css diimpor setelah index.css dan stylesheet layout halaman lain agar tetap berada pada posisi cascade akhir seperti sumber aslinya.
- Aturan dasar Login yang bukan media query tetap berada di index.css; belum ada selector yang dihapus atau digabung.
- Build dan preview untuk commit terbaru wajib diperiksa. Uji visual lintas viewport tetap ditunda sesuai arahan pengguna.

## Audit tahap 13 — pemisahan layout Data Keluarga

- Satu bagian page-owned Data Keluarga dipindahkan secara utuh dari index.css ke src/styles/family-layout.css.
- Bagian tersebut mencakup toolbar/filter mobile, ringkasan warga, kartu keluarga, dan refinement form yang seluruh selector-nya dibatasi ke halaman Data Keluarga.
- 666 baris dipindahkan dengan urutan internal dipertahankan; aturan dasar dan responsive override dalam bagian tersebut tetap bersama.
- Tidak ada perubahan nilai warna, tipografi, spacing, breakpoint, struktur React, atau perilaku aplikasi yang disengaja.
- family-layout.css dimuat sesudah index.css dan stylesheet mobile lintas halaman. Selector scoped keluarga tetap terisolasi; kelompok shared action-button yang berdekatan tidak ikut dipindahkan.
- Build dan preview untuk commit terbaru wajib diperiksa. Uji visual tetap menunggu.

## Audit tahap 14 — pemisahan layout Pembayaran

- Dua puluh blok media query yang seluruh selector-nya dimiliki halaman Pembayaran dipindahkan ke src/styles/payment-layout.css.
- Cakupan meliputi form pembayaran, ringkasan pembayaran, pemilih KK, riwayat pembayaran, receipt actions, dan komposisi responsif terkait.
- 1.399 baris dipindahkan dengan urutan relatif antarkelompok dipertahankan. Blok campuran yang juga mengatur form/data umum, kas, billing, atau komponen lintas halaman sengaja tetap di index.css.
- payment-layout.css dimuat setelah index.css dan stylesheet keluarga. Tidak ada JSX/TSX, state, alur pembayaran, data, atau backend yang diubah.
- Pemeriksaan statis pada batch ini menunjukkan kurung kurawal seimbang di index.css, family-layout.css, payment-layout.css, login-layout.css, dan main.tsx.
- Build dan preview untuk commit terbaru masih harus dipastikan selesai; pemeriksaan visual lintas viewport belum dilakukan karena ditunda oleh pengguna.




## Audit tahap 15 — pemisahan layout Laporan

- Dua kelompok terisolasi yang seluruh selector-nya khusus report-document dipindahkan ke src/styles/reports-layout.css.
- Cakupan mencakup komposisi tampilan layar/mobile, struktur ringkasan dan daftar laporan, serta aturan print untuk dokumen laporan.
- 268 baris dipindahkan dengan urutan relatif kedua kelompok dipertahankan. Aturan dasar laporan yang berada di bagian lain dan blok campuran toolbar/shared tidak ikut dipindahkan.
- reports-layout.css diimpor setelah payment-layout.css dan sebelum login-layout.css. Tidak ada isi laporan, generator PDF, JSX/TSX, atau perilaku ekspor yang diubah.
- Pemeriksaan statis menunjukkan kurung kurawal seimbang pada seluruh stylesheet hasil ekstraksi dan main.tsx.
- Build dan preview untuk head PR terbaru masih harus dikonfirmasi. Uji visual tetap ditunda sampai pengguna siap.




## Audit tahap 16 — pemisahan layout Buku Kas

- Dua belas blok media query yang seluruh selector-nya dimiliki Buku Kas dipindahkan ke src/styles/cash-layout.css.
- Cakupan meliputi kartu saldo dan ringkasan, toolbar/filter ledger, daftar transaksi mobile, serta detail transaksi.
- 232 baris dipindahkan dengan urutan relatif blok dipertahankan. Aturan campuran yang juga mengatur shared panel, form umum, atau halaman lain tetap berada di index.css.
- cash-layout.css diimpor setelah reports-layout.css dan sebelum login-layout.css. Tidak ada nilai visual, JSX/TSX, perhitungan kas, pencatatan transaksi, atau perilaku backend yang diubah.
- Pemeriksaan statis pada file CSS hasil ekstraksi menunjukkan kurung kurawal seimbang. Build dan preview untuk head PR terbaru wajib dipastikan selesai.
- Uji visual lintas viewport tetap ditunda sampai pengguna siap.




## Audit tahap 17 — pemisahan komposisi halaman billing

- Lima puluh satu blok media query dengan selector yang seluruhnya memakai namespace kelas/ID billing dipindahkan ke src/styles/billing-page-layout.css.
- 2.186 baris dipindahkan dengan urutan internal dan urutan antarblok dipertahankan.
- Blok campuran yang mengandung selector umum seperti .data-form atau selector lintas halaman tidak ikut dipindahkan.
- Struktur form Jenis Iuran dan Periode Tagihan tetap berada pada stylesheet khusus yang sudah ada; file baru ini menangani komposisi responsif halaman billing yang tersisa.
- Build dan preview pada commit terbaru masih perlu diperiksa.

## Audit tahap 18 — pemisahan dashboard responsive composition

- Dua puluh lima blok media query yang selector-nya sepenuhnya terbatas pada komposisi finance dashboard dipindahkan dari index.css ke dashboard.css.
- 1.206 baris dipindahkan. Selector yang dipindahkan hanya finance dashboard dan footer yang dibatasi dengan :has(.finance-mobile-dashboard); selector shell umum seperti .topbar dan .content tidak ikut dipindahkan.
- Kelompok hasil ekstraksi ditempatkan di bagian awal dashboard.css, sebelum refinement dashboard yang sebelumnya sudah ada. Karena dashboard.css diimpor setelah index.css, posisi ini mempertahankan fakta bahwa semua aturan dashboard lama tetap lebih akhir daripada legacy index.css dan refinement yang sudah ada tetap menjadi lapisan terakhir.
- Urutan relatif 25 blok yang dipindahkan dipertahankan.
- Tidak ada nilai deklarasi, breakpoint, JSX/TSX, perilaku aplikasi, maupun konfigurasi backend yang sengaja diubah.
- Pemeriksaan statis setelah ekstraksi menunjukkan keseimbangan kurung kurawal pada stylesheet utama dan seluruh stylesheet halaman yang diperiksa.
- Build dan preview commit terbaru harus dipastikan berhasil sebelum batch dianggap tervalidasi; pengujian visual tetap ditunda sesuai arahan pengguna.




## Audit tahap 19 — verifikasi import dan batas migrasi tersisa

- Seluruh 19 stylesheet yang diimpor oleh src/main.tsx berhasil ditemukan pada branch kerja.
- Pemeriksaan statis terhadap setiap stylesheet menunjukkan kurung kurawal seimbang dan tidak ditemukan kedalaman kurung negatif.
- Urutan import ditinjau ulang: foundation dan shell dasar tetap mendahului legacy CSS; shell override tetap tepat setelah index.css; page-owned styles berada pada bagian akhir sesuai urutan cascade yang tercatat.
- Audit sisa index.css menemukan kelompok yang masih bercampur: application shell/header/bottom navigation, finance dashboard bersama shell, generic data form, account popover, mobile viewport guard, serta beberapa kategori dan shared state components.
- Kelompok tersebut sengaja belum dipindahkan secara mekanis karena satu media query mengatur beberapa pemilik halaman atau karena ada selector yang ditimpa lagi di bagian berikutnya. Pemindahan tanpa audit cascade lengkap berisiko mengubah tampilan.
- index.css masih aktif dengan 9.087 baris dan 113 media-query occurrences. Angka ini adalah baseline untuk tahap migrasi berikutnya, bukan bukti bahwa seluruh responsive CSS telah dipisahkan.
- Build dan publikasi GitHub Pages Preview pada commit e85f744600230a7f89e5dc826873c12743391686 telah selesai sukses. Pemeriksaan visual manual lintas viewport masih belum dilakukan.
- Tahap berikutnya harus menginventarisasi kepemilikan selector yang tersisa, memeriksa JSX/TSX dan aturan override berikutnya, lalu memindahkan hanya kelompok yang terbukti terisolasi.




## Audit tahap 20 — pemisahan layout Manajemen Kategori Kas

- Seluruh bagian styling Kategori Kas yang terisolasi (base rules dan dua media query mobile) dipindahkan sebagai satu urutan utuh ke src/styles/category-management-layout.css.
- Cakupan meliputi kartu ringkasan kategori, panel daftar, search/filter, form kategori, kartu kategori mobile, dan kontrol aksi edit/hapus/aktif.
- Urutan deklarasi dan kedua media query dipertahankan persis seperti bagian sumber; tidak ada aturan category-owned yang tersisa setelah batas bagian tersebut di index.css.
- Selector diperiksa terhadap src/components/CategoryManagementPage.tsx. Tidak ada perubahan pada komponen, state, data kategori, atau perilaku aksi.
- File baru dimuat setelah cash-layout.css dan sebelum login-layout.css. Tidak ada selector kategori yang dipindahkan dari halaman lain.
- Build perlu dijalankan ulang pada head terbaru untuk memastikan stylesheet baru ikut terbundle.




## Audit tahap 21 — pemindahan final refinement Buku Kas

- Seluruh rangkaian final refinement Buku Kas pada bagian akhir index.css dipindahkan ke src/styles/cash-layout.css.
- Cakupan meliputi transaction detail sheet, hierarki spacing halaman, ringkasan tiga kartu, dan penyesuaian ukuran nominal berdasarkan panjang angka.
- Urutan deklarasi tetap sama; seluruh selector merupakan selector cash-owned atau selector komponen yang hanya berada di dalam elemen cash-detail.
- cash-layout.css sekarang dimuat setelah category-management-layout.css, sesuai urutan asli kedua bagian pada index.css.
- Tidak ada perubahan nilai CSS, JSX/TSX, formula saldo, data transaksi, atau perilaku.
- Pemeriksaan statis dan build perlu dilakukan pada commit terbaru setelah pemindahan.




## Audit tahap 22 — pemisahan komposisi Menu Lainnya

- Aturan khusus halaman Menu Lainnya dipindahkan dari dua bagian terpisah di index.css ke src/styles/mobile-more-layout.css.
- Cakupan meliputi grup kartu menu mobile, modal konfirmasi, heading page, dan penyesuaian viewport sempit.
- Aturan laporan yang berada di antara dua bagian tetap di index.css; hanya selector .mobile-more-* yang dipindahkan.
- mobile-more-layout.css dimuat sesudah shell-overrides.css dan sebelum design tokens serta shared mobile layers. Dengan demikian, mobile-page-layout.css tetap dapat menimpa ukuran grid/kartu seperti urutan cascade sebelumnya.
- Selector diperiksa terhadap src/components/MobileMoreMenu.tsx. Tidak ada perubahan komponen, daftar menu, aksi logout, atau modal behavior.
- Build dan Preview perlu diverifikasi kembali setelah ekstraksi ini.




## Audit tahap 23 — pemisahan layout akun dan popover header

- Seluruh blok akun yang berurutan dipindahkan dari index.css ke src/styles/account-layout.css.
- Cakupan meliputi account dropdown, informasi role, avatar/identity, account profile/access panels, serta koreksi posisi popover pada header mobile.
- Selector diverifikasi terhadap src/components/Topbar.tsx dan src/App.tsx. Bagian yang mengatur topbar/topbar-right hanya untuk menjaga popover akun tetap terjangkar; tidak ada header umum lain yang dipindahkan.
- Urutan internal deklarasi dan media query dipertahankan. File dimuat setelah cash-layout.css dan sebelum login-layout.css; selector akun tidak berbenturan dengan halaman kas/kategori.
- Tidak ada perubahan pada Auth, role/permission, sign-out, data profil, JSX/TSX, atau behavior.
- Build dan Preview wajib diperiksa ulang pada head terbaru.




## Audit tahap 24 — pemisahan feedback, loading, dan dashboard actions

- Styling NoticeToast dan ActionDialogs dipindahkan sebagai satu kelompok feedback overlay ke src/styles/feedback-state.css.
- Branded portal loading screen dan indikator refresh terkait dipindahkan ke file yang sama, mempertahankan urutan setelah dialog styles.
- Mobile dashboard welcome actions dan refresh button dipindahkan ke src/styles/dashboard-actions-layout.css. Selector dicocokkan dengan DashboardWelcome.tsx; komposisi dashboard utama tetap di dashboard.css.
- Selector yang dipindahkan dibatasi pada notice/action-confirm, portal-loading/refresh, dan dashboard welcome actions. Shared viewport guard/header rules tetap di index.css.
- Import ditempatkan setelah billing page layer dan sebelum account/category/cash layers untuk menjaga urutan cascade antarbagian akhir.
- Tidak ada perubahan pada dialog state, loading logic, refresh handler, JSX/TSX, atau visual values.
- Build dan Preview harus diperiksa kembali setelah ekstraksi.




## Audit tahap 25 — pemisahan layout Pengaturan

- Seluruh blok refinement Pengaturan yang berurutan dipindahkan ke src/styles/settings-layout.css.
- Cakupan meliputi accordion heading/icon, panel spacing, nested data forms, report grid, table/mobile record list, dan status pill Pengaturan.
- Semua selector pada bagian yang dipindahkan memiliki scope .settings- atau .settings-accordion; tidak ada aturan form global yang ikut dipindahkan.
- Urutan base rule dan media query desktop/mobile dipertahankan persis seperti sumber.
- Selector dicocokkan dengan markup Pengaturan pada src/App.tsx. Tidak ada perubahan pada form submit, pengelolaan akun, identitas RT, data pengurus, atau permission.
- File dimuat setelah account-layout.css dan sebelum category/cash layout; selector antarhalaman tidak saling bertabrakan.
- Build dan Preview perlu diverifikasi kembali pada head terbaru.




## Audit tahap 26 — pemisahan halaman Pengecualian Iuran

- Blok page-owned Pengecualian Iuran dipindahkan ke src/styles/exceptions-layout.css.
- Cakupan meliputi panel heading, form controls, toolbar filter, mobile record cards, status pill aktif/nonaktif, dan breakpoint tablet untuk form.
- Seluruh selector dalam bagian yang dipindahkan memiliki scope exception-page atau exception-status. Aturan .content dan panel global tetap di index.css.
- Selector diverifikasi terhadap markup Pengecualian Iuran pada src/App.tsx.
- Tidak ada perubahan pada toggle status, penyimpanan pengecualian, perhitungan tagihan, data, atau permission.
- File baru diimpor setelah mobile-more-layout.css dan sebelum shared design-system layers; deklarasi nilainya tidak berubah.
- Build dan Preview perlu dijalankan ulang pada head terbaru.




## Audit tahap 27 — pemindahan pemilih KK pada form periode

- Aturan grid pemilih KK dan kartu checkbox recipient dipindahkan dari index.css ke billing-period-form.css.
- Cakupan hanya .recipient-grid, .recipient-option, dan elemen turunannya, termasuk breakpoint 900px dan 600px.
- Aturan .recipient-picker dan tipografi label yang juga dipakai oleh form umum tetap berada di index.css; tidak ada deklarasi shared data-form yang ikut dipindahkan.
- Urutan base dan breakpoint dipertahankan. Duplikasi 1 kolom pada mobile di blok shared form tetap tidak mengubah hasil karena deklarasi page-owned terakhir memakai nilai yang sama.
- Duplikasi deklarasi 1 kolom pada media query shared di index.css juga dibersihkan; seluruh aturan grid/card recipient kini berada di billing-period-form.css.
- Markup diverifikasi pada src/App.tsx di form pembuatan periode iuran. Tidak ada perubahan pada pemilihan penerima atau pembuatan tagihan.
- Build dan Preview perlu diverifikasi kembali pada head terbaru.




## Audit tahap 28 — konsolidasi base layout Pengaturan

- Base rules Pengaturan yang sebelumnya berada di bagian awal index.css dipindahkan ke settings-layout.css.
- Kelompok ini mencakup accordion shell, summary row, chevron/icon, inline action, dan mobile spacing.
- Base rules ditempatkan sebelum refinement Pengaturan yang sudah diekstrak sebelumnya, sehingga urutan deklarasi antarbagian tetap sama.
- Seluruh selector diverifikasi sebagai .settings-* atau .settings-accordion scoped; tidak ada aturan generik form, tabel, atau report grid yang ikut dipindahkan.
- index.css tidak lagi menyimpan dua kelompok besar layout Pengaturan; sisa selector shared yang terkait tetap berada di legacy layer.
- Build dan Preview perlu dijalankan ulang pada head terbaru.




## Audit tahap 29 — pemisahan komponen Rincian Kas per Kategori

- Styling accordion Rincian Kas per Kategori dipindahkan dari index.css ke src/styles/cash-category-breakdown.css.
- Seluruh selector dalam bagian tersebut memiliki prefix cash-category dan dicocokkan dengan src/components/CashCategoryBreakdown.tsx.
- Cakupan meliputi panel pembungkus, heading, trigger accordion, label jenis transaksi, total, detail rows, dan nilai nominal.
- Urutan internal dipertahankan. Aturan Buku Kas umum dan final cash page refinements tetap berada pada cash-layout.css.
- Tidak ada perubahan pada perhitungan agregasi kategori, state expand/collapse, atau data transaksi.
- File baru dimuat setelah billing-page-layout.css dan sebelum feedback-state.css; tidak ada selector overlap dengan halaman lain.
- Build dan Preview perlu diverifikasi ulang pada head terbaru.




## Audit tahap 30 — konsolidasi aturan Menu Lainnya yang tersisa

- Aturan layout Mobile More yang masih tersisa di index.css telah dipindahkan ke mobile-more-layout.css, termasuk visibilitas desktop, aturan fallback mobile, serta override ukuran kartu dan jarak.
- Refinement heading yang spesifik Mobile More juga dikonsolidasikan di stylesheet halaman.
- Selector master heading yang muncul sebagai bagian dari selector list bersama (Page Standard, Billing, Family, Report, dan Mobile More) sengaja tetap di index.css karena aturan tersebut dimiliki bersama, bukan eksklusif Mobile More.
- Nilai min-height viewport Mobile More dipertahankan pada stylesheet halaman; nilai padding dan komposisi modern tetap menjadi refinement terakhir.
- Selector khusus .mobile-more-* yang tersisa di index.css hanya bagian dari shared master heading typography/responsive rules.
- Tidak ada perubahan JSX/TSX, state menu, navigasi, logout, atau modal.
- Build dan Preview wajib diverifikasi pada commit hasil konsolidasi.




## Audit tahap 31 — pemisahan detail keluarga mobile

- Satu blok responsif yang khusus mengatur sheet detail keluarga dan riwayat tagihan/pembayaran dipindahkan ke family-layout.css.
- Semua selector di dalam blok memiliki scope family-detail atau family-code di dalam family-detail-panel; tidak ada selector form, table, atau panel global yang dipindahkan.
- Urutan deklarasi internal dipertahankan. Aturan penempatan modal yang lebih spesifik tetap berada pada shared viewport layer dan tidak diubah.
- family-layout.css sudah menjadi pemilik komposisi Data Keluarga, sehingga aturan detail keluarga kini berada bersama aturan toolbar, kartu keluarga, dan form.
- Tidak ada perubahan pada JSX/TSX, state detail, kalkulasi tagihan, riwayat pembayaran, atau data.
- Build dan Preview harus diverifikasi pada head hasil pemindahan.

## Audit tahap 29 — penguatan guard stylesheet aktif

- Pemeriksaan direktori `src/styles/` dicocokkan dengan seluruh import CSS di `src/main.tsx`. Seluruh stylesheet aktif saat audit sudah memiliki import; tidak ditemukan file CSS aktif yang tertinggal tanpa dimuat.
- Guard pada `scripts/audit-styles.mjs` diperketat: stylesheet CSS aktif yang tidak diimpor kini menjadi error dan menggagalkan build, bukan sekadar warning.
- Tujuannya menjaga agar file layout baru tidak dibuat atau dipindahkan tanpa terhubung ke entry point aplikasi.
- Pemeriksaan ini tetap bersifat struktural. Ia tidak membuktikan kesetaraan cascade atau tampilan lintas viewport.
- Build #703 pada commit sebelum penguatan guard berstatus SUCCESS. Build ulang untuk commit penguatan ini masih wajib diverifikasi.


## Audit tahap 32 — penguncian urutan import layout

- Guard audit CSS diperluas agar urutan import penting untuk layout juga diperiksa, bukan hanya foundation, shell, legacy CSS, token, dan typography.
- Kontrak kini memastikan `mobile-layout.css` tetap setelah typography, `icons.css` tetap setelah mobile layout, serta `desktop-layout.css` tetap setelah `billing-period-form.css`.
- Pemeriksaan ini mencegah perubahan urutan layer layout secara tidak sengaja saat file CSS ditambah atau dirapikan. Perubahan urutan tetap boleh dilakukan secara sengaja, tetapi harus disertai peninjauan cascade dan pembaruan kontrak audit.
- Tidak ada deklarasi CSS, nilai visual, breakpoint, selector, komponen React, maupun logika aplikasi yang diubah pada tahap ini.
- Validasi build dan preview wajib dilakukan pada commit hasil perubahan guard.


## Audit tahap 33 — ekstraksi komponen pembayaran dan pengelompokan iuran

- Aturan komponen `payment-batch-*`, `receipt-itemized-list`, `billing-month-fee-*`, dan `cancel-reason-dialog` dipindahkan dari bagian akhir `index.css` ke `src/styles/isolated-component-layout.css`.
- Hanya selector terisolasi yang dipindahkan. Aturan footer pemilih keluarga serta aksi pembatalan yang memiliki selector overlap tetap berada di legacy layer untuk menghindari perubahan cascade.
- Deklarasi CSS dipertahankan; tidak ada perubahan JSX/TSX, state, alur pembayaran, data, perhitungan tagihan, Supabase, atau RLS.
- File baru dimuat paling akhir setelah page layers dan ditambahkan ke kontrak audit urutan stylesheet.
- Build dan preview wajib divalidasi pada commit hasil ekstraksi; kesetaraan visual tetap memerlukan pemeriksaan manual di mobile, tablet, dan desktop.

## Tahap 9 — konsolidasi ownership footer pemilih keluarga pembayaran

- Memindahkan aturan `.payment-family-picker-footer` dan state `.payment-family-picker-row:disabled` dari dua lokasi terpisah di `src/index.css` ke `src/styles/payment-layout.css`.
- Kelompok ini hanya dimiliki oleh komponen pemilih keluarga pada alur pembayaran; aturan dasar footer, tombol, teks, dan disabled-row kini berada pada stylesheet halaman yang sama.
- Urutan deklarasi efektif dipertahankan: aturan dasar footer lebih dahulu, lalu refinement footer dan state disabled yang sebelumnya muncul kemudian di legacy stylesheet.
- Aturan responsive footer yang sudah berada di `payment-layout.css` tetap dipertahankan. Tidak ada breakpoint, nilai deklarasi, warna, ukuran, selector, JSX/TSX, state, atau perilaku yang diubah.
- Aturan shared search/input pada media query legacy sengaja tidak dipindahkan karena juga dimiliki komponen lintas halaman.
- Ini merupakan ekstraksi terbatas, bukan klaim bahwa seluruh `index.css` sudah bersih. Mixed shell dan shared responsive rules tetap menjadi legacy layer sampai ada bukti aman untuk migrasi.
- Validasi build, audit stylesheet, dan preview wajib diperiksa pada commit hasil ekstraksi. Pemeriksaan visual manual lintas viewport tetap menjadi bagian tahap 10.
