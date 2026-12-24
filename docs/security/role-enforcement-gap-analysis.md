# Analisis Kesenjangan Pengaktifan Role Petugas

Status: persiapan implementasi pada PR #106. Dokumen ini tidak mengubah database.

## Target role aplikasi
- `super_admin`: akses penuh.
- `ketua_rt`: baca Dashboard, Data Keluarga, Iuran, Pembayaran, Buku Kas, Laporan; boleh membuat Pengumuman.
- `bendahara`: baca menu keuangan; boleh membuat periode iuran, mencatat pembayaran, mencatat transaksi kas, dan menerbitkan/menyiapkan laporan sesuai kesepakatan.
- `sekretaris`: baca Data Keluarga dan Pengumuman; boleh tambah/edit/impor/ekspor keluarga dan membuat pengumuman; tidak boleh menghapus keluarga.
- `admin_petugas`: belum diberi kewenangan operasional sampai tugasnya ditentukan.

## Temuan database saat ini (read-only)
1. `public.user_roles.role` sudah berupa kolom teks, jadi dapat menyimpan nama role baru tanpa menambah tabel.
2. `public.get_my_role()` saat ini hanya mengembalikan `super_admin`, `admin`, atau `NULL`.
3. `private.is_staff()` hanya mengenali `super_admin` dan `admin`.
4. Banyak kebijakan RLS dan fungsi `SECURITY DEFINER` masih memakai pemeriksaan umum `private.is_staff()`. Memasukkan role baru ke pemeriksaan umum tersebut akan memberi akses terlalu luas, tidak sesuai matriks.
5. Pengelolaan akun melalui Edge Function `manage-rt-staff` saat ini membuat akun dengan role `admin` dan hanya mengizinkan pengelolaan akun target yang ber-role `admin`.

## Pekerjaan yang harus selesai sebelum role baru diaktifkan
- [ ] Tambahkan pilihan role di pengelolaan akun Super Admin dan validasi role di Edge Function.
- [ ] Ubah resolver role database agar mengembalikan role individual dari `user_roles`.
- [ ] Buat pemeriksaan hak akses spesifik di database, bukan memperluas `is_staff()` secara umum.
- [ ] Tinjau dan batasi RLS untuk keluarga, periode/tagihan, pembayaran, kas, laporan, dan pengumuman sesuai matriks.
- [ ] Tinjau fungsi `SECURITY DEFINER` dan hak `EXECUTE` agar role tidak dapat melewati pembatasan RLS.
- [ ] Pertahankan aturan Super Admin, trigger sinkronisasi pembayaran ke buku kas, dan riwayat/audit.
- [ ] Uji role satu per satu dengan akun uji sebelum migrasi apa pun diterapkan.

## Batas keselamatan
Tidak boleh mengaktifkan role baru hanya dengan mengubah `get_my_role()` atau memperluas `private.is_staff()`. Hal itu dapat menyebabkan role menerima izin database yang lebih luas daripada tugasnya. Perubahan database dan deployment hanya dilakukan setelah rancangan kebijakan diuji dan mendapat persetujuan eksplisit.
