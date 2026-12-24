import { supabase } from "../lib/supabase";
import type { Role } from "../types";

type SupabaseClient = NonNullable<typeof supabase>;

export async function fetchPortalData(client: SupabaseClient, role: Role) {
  const baseQueries = await Promise.all([
    client.from("keluarga").select("id,id_kk,kode_kk,nama_kepala_keluarga,blok,no_rumah,no_hp,status_hunian,jenis_hunian,jumlah_anggota,catatan").order("id_kk"),
    client.from("periode_iuran").select("id,jenis_iuran_id,kode_periode,nama_periode,nominal,tanggal_mulai,tanggal_akhir,tanggal_jatuh_tempo,target_penerima,status_periode").order("tanggal_mulai",{ascending:false}),
    client.from("tagihan_iuran").select("id,periode_iuran_id,id_kk,nominal_tagihan,tanggal_jatuh_tempo,status_tagihan").order("id",{ascending:false}),
    client.from("transaksi_kas").select("id,kategori_id,jenis_transaksi,tanggal_transaksi,nominal,metode_pembayaran,keterangan,status_transaksi,pembayaran_iuran_id,pembayaran_iuran_batch_id").order("tanggal_transaksi",{ascending:false}).order("id",{ascending:false}),
    client.from("kategori_kas").select("id,kode_kategori,nama_kategori,jenis_transaksi,aktif").order("id"),
    client.from("pembayaran_iuran").select("id,tagihan_iuran_id,tanggal_bayar,nominal_bayar,metode_pembayaran,status_pembayaran,nomor_bukti,catatan").order("tanggal_bayar",{ascending:false}),
    client.from("pembayaran_iuran_batch_detail").select("id,pembayaran_batch_id,tagihan_iuran_id,nominal_bayar"),
    client.from("pembayaran_iuran_batch").select("id,tanggal_bayar,metode_pembayaran,status_pembayaran,nomor_kwitansi"),
    client.from("jenis_iuran").select("id,kode_iuran,nama_iuran,kategori,frekuensi,deskripsi,aktif,kategori_kas_id").order("id"),
    client.from("pengaturan_rt").select("*").eq("id",1).maybeSingle(),
    client.from("susunan_pengurus_rt").select("id,jabatan,nama_petugas,no_hp,aktif").eq("aktif",true).order("id"),
    client.from("periode_iuran_penerima").select("periode_iuran_id,id_kk"),
  ]);

  const [families, periods, bills, cash, categories, payments, batchDetails, batches, types, settings, officers, recipients] = baseQueries;
  const firstError = baseQueries.find((query) => query.error)?.error;
  const exceptions = role === "super_admin" || role === "ketua_rt"
    ? await client.from("pengecualian_iuran_kk").select("id,id_kk,jenis_perlakuan,nominal_khusus,alasan,aktif,berlaku_mulai,berlaku_sampai").order("id",{ascending:false})
    : null;

  return {
    families,
    periods,
    bills,
    cash,
    categories,
    payments,
    batchDetails,
    batches,
    types,
    settings,
    officers,
    recipients,
    exceptions,
    firstError,
  };
}
