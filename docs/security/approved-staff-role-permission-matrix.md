# Matriks Hak Akses Pengurus — Disetujui

Status: acuan role dasar yang dikonfirmasi pengguna pada 25 Desember 2026.
Berlaku untuk: `ketua_rt`, `bendahara`, dan `sekretaris` pada PR #106.
Super Admin tetap memiliki kewenangan tertinggi. `admin_petugas` tetap deny-by-default sampai ada penugasan eksplisit.

## Prinsip utama

- Hak akses diberikan berdasarkan tugas jabatan, bukan sekadar menyembunyikan menu.
- Izin membaca tidak otomatis memberikan izin menulis.
- Setiap operasi tulis harus memiliki permission khusus dan diperiksa kembali di server/database.
- Hak yang tidak tercantum secara eksplisit tidak diberikan.
- Penghapusan data, pembatalan pembayaran, pengelolaan kategori kas, pengaturan RT, pengelolaan akun, serta penutupan/penerbitan tagihan tetap di luar kewenangan ketiga role ini sampai disetujui terpisah.

## Matriks

| Aktivitas | Ketua RT | Bendahara | Sekretaris |
|---|---|---|---|
| Melihat dashboard dan informasi yang diizinkan | Baca | Baca | Baca |
| Melihat data keluarga | Baca | Baca | Baca |
| Menambah dan mengedit data keluarga | — | — | Izin |
| Impor data keluarga | — | — | Izin |
| Ekspor data keluarga | — | — | Izin |
| Membuat periode iuran | — | Izin | — |
| Mencatat pembayaran | — | Izin | — |
| Mencatat transaksi kas | — | Izin | — |
| Melihat laporan keuangan | Baca | Baca | Baca |
| Menerbitkan laporan keuangan | — | Izin | — |
| Membuat pengumuman | Izin | — | Izin |
| Mengedit/menghapus/menerbitkan pengumuman | — | — | — |

Keterangan: “Izin” berarti hanya tindakan yang disebut pada baris tersebut. Tindakan lain pada modul yang sama tidak ikut diberikan.

## Pemetaan permission role dasar

### Ketua RT — `ketua_rt`

- Read-only untuk informasi yang memang tersedia bagi Ketua RT.
- Tambahan satu izin tulis: `announcements.create`.
- Tidak mendapat izin edit, hapus, atau menerbitkan pengumuman melalui izin tersebut.

### Bendahara — `bendahara`

- `periods.create`: membuat periode iuran saja; tidak mencakup penerbitan tagihan atau penutupan periode.
- `payments.record`: mencatat pembayaran; tidak mencakup pembatalan atau reversal.
- `cash.record`: mencatat transaksi kas; tidak mencakup pengelolaan kategori atau saldo awal.
- `reports.publish`: menerbitkan laporan; tetap dapat membaca laporan.
- Tidak mendapat `dues.manage`, `payments.manage`, atau `cash.manage` yang cakupannya lebih luas.

### Sekretaris — `sekretaris`

- `families.manage`: menambah dan mengedit data keluarga.
- `families.import` dan `families.export`: impor dan ekspor data keluarga.
- Penghapusan keluarga tetap dilarang dan memerlukan izin terpisah `families.delete` yang tidak diberikan kepada Sekretaris.
- `announcements.create`: membuat pengumuman saja; tidak mencakup edit, hapus, atau penerbitan.

## Izin yang tetap tidak diberikan

Role Ketua RT, Bendahara, dan Sekretaris tidak memperoleh izin berikut melalui role dasar:

- `families.delete`
- `dues.manage` (termasuk tindakan pengelolaan/penerbitan/penutupan yang lebih luas dari membuat periode)
- `payments.manage` (termasuk pembatalan/reversal)
- `cash.manage` atau `cash.categories.manage`
- `announcements.manage`
- `settings.manage`, `officers.manage`
- `exceptions.manage`
- `staff.manage`, `access.manage`

Permission override per akun tetap tunduk pada aturan hybrid, validasi server-side, audit log, dan perlindungan permission Super Admin.

## Catatan implementasi dan batas keamanan

Perubahan katalog permission pada PR #106 hanya menetapkan baseline resolver UI. Saat ini database produksi masih menggunakan helper role staf generik dan belum menegakkan permission hybrid ini. Karena itu, perubahan ini **belum boleh dianggap sebagai pengamanan server-side yang selesai** dan tidak boleh dipakai untuk mengklaim role sudah aman di produksi.

Sebelum diaktifkan, setiap operasi harus dipetakan ke RLS/RPC/Edge Function dan diuji melalui permintaan langsung, bukan hanya tampilan UI. Secara khusus, validasi harus memastikan:
- Ketua RT tidak dapat menjalankan operasi tulis selain membuat pengumuman.
- Bendahara hanya dapat membuat periode, mencatat pembayaran/kas, dan menerbitkan laporan.
- Sekretaris hanya dapat menambah/mengedit/impor/ekspor data keluarga dan membuat pengumuman.
- Penghapusan, pembatalan, perubahan konfigurasi, dan pengelolaan akun tetap ditolak.
- Operasi pembayaran tetap atomik dengan sinkronisasi Buku Kas.

Tidak ada perubahan database, RLS, grant, function, data, akun, atau deployment produksi yang dilakukan melalui dokumen ini.
