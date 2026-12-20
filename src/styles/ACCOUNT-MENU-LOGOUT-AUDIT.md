# Audit Kepemilikan Account Menu & Logout — Tahap 5

Branch: `refactor/ui-layout-architecture`
PR: #80 (Draft)
Jenis audit: markup, selector ownership, dan cascade; tanpa perubahan visual.

## Cakupan

- Account menu pada `Topbar.tsx`.
- Account dropdown dan aksi logout pada topbar.
- Logout pada halaman Menu Lainnya.
- Aturan mobile untuk avatar, posisi popover, overflow, stacking, dan ukuran dropdown.

## Hasil pemeriksaan markup

Markup account menu berasal dari `Topbar.tsx`. Selector yang digunakan mencakup:

- `.account-menu-wrap`
- `.user-chip`
- `.avatar`
- `.account-dropdown`
- `.account-dropdown-logout`
- `.topbar-logout`

Aksi keluar pada Menu Lainnya memiliki konteks dan selector tersendiri, yaitu `.mobile-more-logout`. Kedua logout tersebut tidak boleh disatukan hanya karena sama-sama menjalankan aksi keluar: struktur, posisi, dan konteks interaksinya berbeda.

## Temuan cascade

1. `account-layout.css` memuat beberapa lapisan aturan `.account-dropdown` dan `.account-menu-wrap`. Aturan tersebut merupakan rangkaian evolusi layout: ukuran awal, versi compact, lalu koreksi posisi popover mobile.
2. Pada mobile, aturan terakhir mengembalikan popover ke posisi absolute yang berjangkar pada avatar. Aturan ini mengandalkan `topbar` dan `topbar-right` yang overflow-visible serta stacking context account menu.
3. `shell-overrides.css` memuat warna dan state logout mobile untuk Menu Lainnya dan account dropdown. Aturan account dropdown tersebut memiliki specificity lebih tinggi daripada sebagian aturan dasar account layout.
4. Urutan import saat ini menempatkan `account-layout.css` setelah `shell-overrides.css`. Karena itu, pemindahan atau penggabungan selector tanpa menghitung specificity dan urutan import berpotensi mengubah warna, posisi, atau ukuran.
5. `index.css` masih memiliki beberapa referensi `.topbar-logout` yang berasal dari konteks berbeda. Jangan menghapusnya berdasarkan pencarian selector saja; perlu dicocokkan dengan markup dan breakpoint yang relevan.

## Keputusan

Tidak ada CSS dipindahkan atau dihapus pada tahap ini. Belum ditemukan satu kelompok deklarasi yang bisa dipindahkan tanpa risiko mengubah cascade account popover atau logout.

## Syarat ekstraksi berikutnya

- Cocokkan seluruh kemunculan `.topbar-logout` dengan markup aktual dan konteks breakpoint.
- Bandingkan specificity serta urutan deklarasi `.account-dropdown` lintas stylesheet.
- Uji popover pada 360px, 390px, 430px, 600px, 601px, 760px, 768px, dan desktop.
- Uji avatar anchor, batas tinggi dropdown, scroll internal, clipping, stacking, dan tombol logout.
- Pastikan semua konteks logout tetap memiliki target sentuh dan kontras yang sama.

## Status

Tahap 5 audit account menu/logout selesai pada level source inspection. Tidak ada perubahan UI pada tahap ini. Validasi visual tetap diperlukan sebelum menyatakan layout mobile dan desktop identik.
