-- DRAFT ONLY — NOT APPLY-READY / DO NOT RUN IN PRODUCTION
-- Payment-to-cash synchronization with automatic Kas Iuran Warga allocation.
-- Depends on the schema foundation and RPC locking helper drafts.
-- Exact trigger function names verified from the live database on 2026-12-08.
--
-- These triggers use the same kantong_kas row lock as manual expenses and
-- transfers. This serializes balance-changing operations for IURAN_WARGA.

begin;

create or replace function private.sinkron_pembayaran_ke_buku_kas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_kategori_id bigint;
  v_kantong_id bigint;
begin
  if new.status_pembayaran <> 'tercatat' then
    return new;
  end if;

  -- Lock the resident-dues pocket before inserting its cash ledger row.
  select id into v_kantong_id
  from public.kantong_kas
  where kode_kantong='IURAN_WARGA' and aktif=true
  for update;

  if v_kantong_id is null then
    raise exception 'Kantong Kas Iuran Warga tidak ditemukan atau tidak aktif.';
  end if;

  select id into v_kategori_id
  from public.kategori_kas
  where kode_kategori='PEMASUKAN-IURAN' and aktif=true
  for share;

  if v_kategori_id is null then
    raise exception 'Kategori Iuran Kas RT tidak ditemukan atau tidak aktif.';
  end if;

  insert into public.transaksi_kas (
    kantong_kas_id,kategori_id,jenis_transaksi,tanggal_transaksi,nominal,
    metode_pembayaran,keterangan,pembayaran_iuran_id,created_by
  ) values (
    v_kantong_id,v_kategori_id,'pemasukan',
    (new.tanggal_bayar at time zone 'Asia/Jakarta')::date,
    new.nominal_bayar,new.metode_pembayaran,
    'Pembayaran tagihan iuran #' || new.tagihan_iuran_id,
    new.id,new.created_by
  );

  return new;
end;
$function$;

create or replace function private.sinkron_pembayaran_batch_ke_buku_kas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_kategori_id bigint;
  v_kantong_id bigint;
begin
  if new.status_pembayaran <> 'tercatat' then
    return new;
  end if;

  select id into v_kantong_id
  from public.kantong_kas
  where kode_kantong='IURAN_WARGA' and aktif=true
  for update;

  if v_kantong_id is null then
    raise exception 'Kantong Kas Iuran Warga tidak ditemukan atau tidak aktif.';
  end if;

  select id into v_kategori_id
  from public.kategori_kas
  where kode_kategori='PEMASUKAN-IURAN' and aktif=true
  for share;

  if v_kategori_id is null then
    raise exception 'Kategori Iuran Kas RT tidak ditemukan atau tidak aktif.';
  end if;

  insert into public.transaksi_kas (
    kantong_kas_id,kategori_id,jenis_transaksi,tanggal_transaksi,nominal,
    metode_pembayaran,keterangan,pembayaran_iuran_batch_id,created_by
  ) values (
    v_kantong_id,v_kategori_id,'pemasukan',
    (new.tanggal_bayar at time zone 'Asia/Jakarta')::date,
    new.total_nominal,new.metode_pembayaran,
    'Pembayaran gabungan kwitansi ' || new.nomor_kwitansi,
    new.id,new.created_by
  );

  return new;
end;
$function$;

-- Preserve the existing trigger names; CREATE OR REPLACE updates their targets.
alter function private.sinkron_pembayaran_ke_buku_kas() owner to postgres;
alter function private.sinkron_pembayaran_batch_ke_buku_kas() owner to postgres;

commit;

-- REQUIRED REVIEW:
-- 1. Verify both existing AFTER INSERT triggers still point to these functions.
-- 2. Confirm the payment RPC inserts only once and the cash ledger has unique
--    protection against duplicate trigger execution (current design relies on
--    one AFTER INSERT trigger per payment row).
-- 3. Confirm all cash outflow/transfer RPCs lock the same pocket row.
-- 4. Confirm payment batch and single-payment RPCs both use these exact tables.
-- 5. Run concurrent payment-vs-expense and payment-vs-transfer tests in a
--    disposable database; expected outcome is serialized balance visibility.
-- 6. Verify payment date constraints and Jakarta date conversion at boundaries.
