# Portal Digital RT 02 RW 03

Kerangka awal aplikasi React + TypeScript + Vite + Tailwind CSS untuk portal administrasi dan keuangan RT.

## Menjalankan secara lokal

1. Pastikan Node.js versi LTS terpasang.
2. Jalankan `npm install`.
3. Salin `.env.example` menjadi `.env`.
4. Isi URL project dan **Publishable key** Supabase.
5. Jalankan `npm run dev`.

## Build

```bash
npm run build
```

## Keamanan

- Jangan pernah memasukkan `service_role` atau secret key ke frontend.
- Jangan mengubah RLS atau skema database sebelum pemeriksaan kebijakan dan relasi selesai.
- Login hanya untuk akun pengurus yang sudah dibuat oleh Super Admin; tidak ada pendaftaran publik.

## GitHub Pages

Repository ini disiapkan dengan base path `/portal-digital-rt02-rw03/`. Aktifkan GitHub Pages melalui GitHub Actions setelah source diunggah.
