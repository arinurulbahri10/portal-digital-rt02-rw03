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
