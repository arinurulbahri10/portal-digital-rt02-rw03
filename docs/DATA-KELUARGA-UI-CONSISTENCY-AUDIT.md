# Audit Awal — UI Consistency Refinement Data Keluarga

Tanggal audit: 2026-12-31
Base: `main` pada commit `2bd0d78b8a81d62e6c6e0ce4e427252b222bafd1`
Branch kerja: `ui/family-data-consistency-refinement`

## Ruang lingkup yang diperiksa

- `src/App.tsx`: routing halaman Data Keluarga dan wiring handler/state.
- `src/components/FamilyManagementPage.tsx`: komposisi halaman.
- `src/components/FamilyPageToolbar.tsx`: pencarian, filter, Template, Impor, Ekspor, Tambah Keluarga.
- `src/components/FamilyResponsiveList.tsx`: tabel desktop, ringkasan mobile, kartu keluarga, menu aksi.
- `src/components/FamilyMobileSummary.tsx`: kartu statistik mobile.
- `src/components/FamilyFormPanel.tsx`: form tambah/edit keluarga.
- `src/components/FamilyDetailPanel.tsx`: panel detail keluarga.
- `src/components/FamilyEmptyState.tsx`: empty state.
- `src/index.css`: aturan dasar, mobile, refinement lama, dan aturan akhir scoped Data Keluarga.
- `src/styles/design-tokens.css`: token font, warna, radius, spacing, dan tinggi kontrol.
- `package.json`: perintah build dan audit CSS.

## Konfirmasi alur dan batasan

Halaman dirender melalui `active === "Data Keluarga"` di `src/App.tsx`. State dan handler pencarian, filter, impor/ekspor, tambah/edit/hapus, pemilihan detail, serta data keluarga diteruskan ke komponen halaman. Tidak ada perubahan alur atau logika yang diperlukan untuk refinement visual.

## Nilai aktual yang teridentifikasi

### Token resmi

- Font family: `--portal-font-family: "Plus Jakarta Sans", ...`
- Page title: 20px.
- Panel title: 16px.
- Body: 13px.
- Caption: 11px.
- Micro: 10px.
- Compact control height: 42px.
- Action radius: 10px.
- Control radius: 10px.
- Navy: `#172554`.
- Blue: `#2563eb`.
- Page surface: `#E3F1FD`.
- Card surface: `#FFFFFF`.
- Text: `#0f172a`.
- Muted: `#64748b`.

### Toolbar dan tombol

- Aturan global awal `.search-box`: height 35px; input 11px.
- Aturan mobile awal: search box flexes to available width.
- Aturan Data Keluarga mobile pertama: search box min-height 47px.
- Aturan scoped refinement akhir: search box min-height 44px.
- Filter toggle awal: 41×41px; aturan mobile berikutnya mengubah menjadi 39×39px; scoped akhir menetapkan min-height 42px tanpa height eksplisit.
- Tab filter awal: min-height 38px; aturan berikutnya menetapkan height/min-height 39px; scoped akhir menambah min-height 42px tanpa height eksplisit.
- Template/Impor/Ekspor: min-height 34px pada aturan awal; aturan berikutnya 39px.
- Tambah Keluarga: min-height 48px; ukuran font 14px.

### Kartu keluarga

- Kartu mobile pada refinement awal: padding 11px 12px, radius 15px.
- Ikon rumah: 48×48px; aturan lebih baru mengubah menjadi 43×43px.
- Nama kepala keluarga: aturan awal 15px/line-height 1.2, kemudian 14px; aturan akhir scoped menetapkan 14px/1.35, weight 800.
- Detail keluarga: beberapa definisi grid/flex berbeda; ada aturan yang menyusun 3 kolom dengan ellipsis untuk teks detail.
- Tombol aksi: ada aturan 30px, kemudian 34px, dan aturan scoped akhir min-height 42px; pada breakpoint mobile lain ada min-height 44px.
- Badge status aktif/inaktif/pengecualian menggunakan warna khusus; status aktif tetap hijau.

## Temuan audit

1. CSS Data Keluarga tersebar di beberapa blok yang berjauhan pada `src/index.css`, termasuk aturan mobile lama dan scoped refinement akhir.
2. Beberapa selector CSS tidak sesuai dengan markup aktual. JSX memakai `.family-search-row`, sedangkan sebagian aturan menargetkan `.family-filter-row`; aturan layout untuk row filter tersebut berpotensi tidak berlaku.
3. Tinggi kontrol tidak konsisten pada deklarasi sumber: search 44/47px, toggle 39/41/42px, tab 38/39/42px, action tools 34/39px, dan CTA 48px.
4. Tinggi aktual hasil cascade belum dapat dipastikan hanya dari deklarasi CSS karena kombinasi `height`, `min-height`, specificity, dan `!important`; perlu validasi browser setelah refinement.
5. Beberapa aturan kartu keluarga saling override pada breakpoint yang sama. Ini berisiko menimbulkan perbedaan visual antar perangkat dan membuat hasil sulit dipelihara.
6. Design token resmi tersedia, tetapi sejumlah aturan halaman masih menggunakan literal warna, radius, dan ukuran. Refinement harus tetap scoped dan tidak menambah/mengubah token global.
7. Struktur kartu saat ini menempatkan ikon, nama, badge, dan tombol tiga titik dalam satu flex row. Nama panjang harus tetap memiliki ruang fleksibel dan tidak mendorong badge/menu keluar viewport.
8. Markup saat ini menampilkan aksi kartu secara expandable melalui tombol tiga titik; perilaku ini harus dipertahankan.
9. Ringkasan statistik mobile dirender sebelum daftar kartu; urutan ini tidak boleh diubah.

## Rencana refinement aman

- Pertahankan seluruh komponen React, props, handler, urutan tombol, dan perilaku.
- Konsolidasikan hanya aturan CSS Data Keluarga yang benar-benar relevan dalam satu blok scoped; jangan menghapus aturan bersama sebelum audit selector/cascade memastikan tidak digunakan halaman lain.
- Selaraskan tinggi search dan filter toggle, tab filter, serta tombol Template/Impor/Ekspor dengan satu standar per kelompok.
- Pertahankan CTA Tambah Keluarga sebagai aksi utama.
- Gunakan token font family dan ukuran tipografi resmi; warna tetap mengikuti palet halaman saat ini.
- Rapikan struktur kartu dengan flex/grid yang tahan nama panjang, min-width:0, dan wrapping yang sesuai.
- Uji pada lebar 390px dan 430px serta breakpoint 600px; periksa juga desktop agar tabel tidak berubah.

## Belum dilakukan

- Belum ada perubahan CSS/komponen pada branch ini.
- Belum ada build/test karena belum ada perubahan kode.
- Belum ada pemeriksaan visual browser pada perangkat mobile.
- Screenshot mobile acuan tidak terlampir pada percakapan yang sedang berjalan; validasi visual akhir tetap memerlukan screenshot/preview yang dapat diperiksa.

## Keputusan

Audit implementasi awal selesai. Implementasi refinement dilanjutkan secara terisolasi setelah baseline visual mobile tersedia, agar keputusan tampilan tidak didasarkan pada perkiraan.
