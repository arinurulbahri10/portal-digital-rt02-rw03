-- DRAFT ONLY — NOT APPLY-READY / DO NOT RUN IN PRODUCTION
-- Cancellation RPCs for single and batch iuran payments.
-- Depends on:
--   docs/sql/kantong-kas-schema-foundation-draft.sql
--   docs/sql/kantong-kas-rpc-layer-draft.sql
--
-- User-approved rule: cancellation remains allowed even when it makes
-- Kas Iuran Warga negative. Linked cash rows are marked dibatalkan, never
-- deleted. Every cancellation requires a reason and writes an audit log.
--
-- No SQL in this file has been executed against Supabase.

begin;

-- Reason is nullable for compatibility with historical cancellations.
-- New cancellation RPCs enforce a non-empty reason.
alter table public.pembayaran_iuran
  add column if not exists alasan_pembatalan text;

alter table public.pembayaran_iuran_batch
  add column if not exists alasan_pembatalan text;

-- ---------------------------------------------------------------------------
-- 1) Replace existing cancellation sync triggers with lock-aware versions.
--    RPCs below acquire the same IURAN_WARGA lock before updating payment.
--    Trigger locking is retained as defense-in-depth for trusted server paths.
-- ---------------------------------------------------------------------------
create or replace function private.sinkron_pembatalan_pembayaran_kas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_kantong_id bigint;
begin
  if old.status_pembayaran='tercatat'
     and new.status_pembayaran='dibatalkan' then

    select id into v_kantong_id
    from public.kantong_kas
    where kode_kantong='IURAN_WARGA'
    for update;

    if v_kantong_id is null then
      raise exception 'Kantong Kas Iuran Warga belum tersedia.';
    end if;

    update public.transaksi_kas
    set status_transaksi='dibatalkan'
    where pembayaran_iuran_id=new.id
      and status_transaksi='tercatat';
  end if;

  return new;
end;
$function$;

create or replace function private.sinkron_pembatalan_pembayaran_batch_ke_kas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_kantong_id bigint;
begin
  if old.status_pembayaran='tercatat'
     and new.status_pembayaran='dibatalkan' then

    select id into v_kantong_id
    from public.kantong_kas
    where kode_kantong='IURAN_WARGA'
    for update;

    if v_kantong_id is null then
      raise exception 'Kantong Kas Iuran Warga belum tersedia.';
    end if;

    update public.transaksi_kas
    set status_transaksi='dibatalkan'
    where pembayaran_iuran_batch_id=new.id
      and status_transaksi='tercatat';
  end if;

  return new;
end;
$function$;

-- ---------------------------------------------------------------------------
-- 2) Single-payment cancellation. Lock order is payment row -> pocket row.
--    This path deliberately does NOT reject a negative post-cancellation
--    balance. Audit insertion and status update share the same transaction.
-- ---------------------------------------------------------------------------
create or replace function private.batalkan_pembayaran_iuran(
  p_pembayaran_id bigint,
  p_alasan text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid;
  v_status text;
  v_nominal numeric(14,2);
  v_kantong_id bigint;
  v_saldo_sebelum numeric;
  v_saldo_sesudah numeric;
begin
  v_user := auth.uid();
  if v_user is null or not private.is_staff() then
    raise exception 'Akses ditolak.';
  end if;
  if p_pembayaran_id is null then
    raise exception 'ID pembayaran wajib diisi.';
  end if;
  if nullif(trim(coalesce(p_alasan,'')),'') is null then
    raise exception 'Alasan pembatalan wajib diisi.';
  end if;

  select status_pembayaran,nominal_bayar
    into v_status,v_nominal
  from public.pembayaran_iuran
  where id=p_pembayaran_id
  for update;

  if not found then
    raise exception 'Pembayaran tidak ditemukan.';
  end if;
  if v_status <> 'tercatat' then
    raise exception 'Pembayaran sudah dibatalkan atau tidak aktif.';
  end if;

  select id into v_kantong_id
  from public.kantong_kas
  where kode_kantong='IURAN_WARGA' and aktif=true
  for update;

  if v_kantong_id is null then
    raise exception 'Kantong Kas Iuran Warga tidak ditemukan atau tidak aktif.';
  end if;

  v_saldo_sebelum := private.hitung_saldo_kantong_terkunci(v_kantong_id);

  update public.pembayaran_iuran
  set status_pembayaran='dibatalkan',
      alasan_pembatalan=trim(p_alasan)
  where id=p_pembayaran_id;

  -- AFTER UPDATE trigger has marked the linked cash transaction as cancelled.
  v_saldo_sesudah := private.hitung_saldo_kantong_terkunci(v_kantong_id);

  insert into public.audit_logs(
    user_id,aktivitas,nama_tabel,data_id,keterangan
  ) values (
    v_user,
    'Pembatalan pembayaran iuran',
    'pembayaran_iuran',
    p_pembayaran_id::text,
    jsonb_build_object(
      'nominal_dibatalkan',v_nominal,
      'alasan',trim(p_alasan),
      'kantong','IURAN_WARGA',
      'saldo_sebelum',v_saldo_sebelum,
      'saldo_sesudah',v_saldo_sesudah,
      'dampak_saldo',v_saldo_sesudah-v_saldo_sebelum
    )::text
  );
end;
$function$;

-- ---------------------------------------------------------------------------
-- 3) Batch-payment cancellation. It records one audit entry for the receipt.
--    The cash ledger contains one aggregate transaction for the batch.
-- ---------------------------------------------------------------------------
create or replace function private.batalkan_pembayaran_iuran_batch(
  p_pembayaran_batch_id bigint,
  p_alasan text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid;
  v_status text;
  v_nominal numeric(14,2);
  v_nomor_kwitansi text;
  v_kantong_id bigint;
  v_saldo_sebelum numeric;
  v_saldo_sesudah numeric;
begin
  v_user := auth.uid();
  if v_user is null or not private.is_staff() then
    raise exception 'Akses ditolak.';
  end if;
  if p_pembayaran_batch_id is null then
    raise exception 'ID pembayaran gabungan wajib diisi.';
  end if;
  if nullif(trim(coalesce(p_alasan,'')),'') is null then
    raise exception 'Alasan pembatalan wajib diisi.';
  end if;

  select status_pembayaran,total_nominal,nomor_kwitansi
    into v_status,v_nominal,v_nomor_kwitansi
  from public.pembayaran_iuran_batch
  where id=p_pembayaran_batch_id
  for update;

  if not found then
    raise exception 'Pembayaran gabungan tidak ditemukan.';
  end if;
  if v_status <> 'tercatat' then
    raise exception 'Pembayaran gabungan sudah dibatalkan atau tidak aktif.';
  end if;

  select id into v_kantong_id
  from public.kantong_kas
  where kode_kantong='IURAN_WARGA' and aktif=true
  for update;

  if v_kantong_id is null then
    raise exception 'Kantong Kas Iuran Warga tidak ditemukan atau tidak aktif.';
  end if;

  v_saldo_sebelum := private.hitung_saldo_kantong_terkunci(v_kantong_id);

  update public.pembayaran_iuran_batch
  set status_pembayaran='dibatalkan',
      alasan_pembatalan=trim(p_alasan)
  where id=p_pembayaran_batch_id;

  v_saldo_sesudah := private.hitung_saldo_kantong_terkunci(v_kantong_id);

  insert into public.audit_logs(
    user_id,aktivitas,nama_tabel,data_id,keterangan
  ) values (
    v_user,
    'Pembatalan pembayaran iuran gabungan',
    'pembayaran_iuran_batch',
    p_pembayaran_batch_id::text,
    jsonb_build_object(
      'nomor_kwitansi',v_nomor_kwitansi,
      'nominal_dibatalkan',v_nominal,
      'alasan',trim(p_alasan),
      'kantong','IURAN_WARGA',
      'saldo_sebelum',v_saldo_sebelum,
      'saldo_sesudah',v_saldo_sesudah,
      'dampak_saldo',v_saldo_sesudah-v_saldo_sebelum
    )::text
  );
end;
$function$;

-- Public wrappers; authenticated users can invoke only these guarded actions.
create or replace function public.batalkan_pembayaran_iuran(
  p_pembayaran_id bigint,
  p_alasan text
)
returns void
language sql
security definer
set search_path = ''
as $function$
  select private.batalkan_pembayaran_iuran(p_pembayaran_id,p_alasan);
$function$;

create or replace function public.batalkan_pembayaran_iuran_batch(
  p_pembayaran_batch_id bigint,
  p_alasan text
)
returns void
language sql
security definer
set search_path = ''
as $function$
  select private.batalkan_pembayaran_iuran_batch(p_pembayaran_batch_id,p_alasan);
$function$;

revoke all on function public.batalkan_pembayaran_iuran(bigint,text) from public,anon;
revoke all on function public.batalkan_pembayaran_iuran_batch(bigint,text) from public,anon;
grant execute on function public.batalkan_pembayaran_iuran(bigint,text) to authenticated;
grant execute on function public.batalkan_pembayaran_iuran_batch(bigint,text) to authenticated;

revoke all on function private.batalkan_pembayaran_iuran(bigint,text) from public,anon,authenticated;
revoke all on function private.batalkan_pembayaran_iuran_batch(bigint,text) from public,anon,authenticated;

-- SECURITY DEFINER ownership is material: audit_logs INSERT is admin-only
-- under RLS, while the cancellation action is available to authorized staff.
-- postgres owns the existing trusted trigger functions and has BYPASSRLS.
alter function private.sinkron_pembatalan_pembayaran_kas() owner to postgres;
alter function private.sinkron_pembatalan_pembayaran_batch_ke_kas() owner to postgres;
alter function private.batalkan_pembayaran_iuran(bigint,text) owner to postgres;
alter function private.batalkan_pembayaran_iuran_batch(bigint,text) owner to postgres;
alter function public.batalkan_pembayaran_iuran(bigint,text) owner to postgres;
alter function public.batalkan_pembayaran_iuran_batch(bigint,text) owner to postgres;

commit;

-- REQUIRED REVIEW / TESTS BEFORE APPLY:
-- 1. Confirm the foundation and RPC helper functions exist in the same migration
--    transaction/order; otherwise this file will not compile.
-- 2. Confirm all payment table updates from authenticated clients are denied
--    (current live grants show SELECT only for authenticated on both payment
--    tables; verify again in final migration).
-- 3. Confirm trigger names still point to the replaced functions.
-- 4. Confirm payment insertion triggers lock IURAN_WARGA before inserting the
--    linked cash row, using the same pocket lock as expenses/transfers.
-- 5. Current live grants show authenticated INSERT/UPDATE/DELETE on transaksi_kas,
--    but RLS is enabled and the only discovered policy is SELECT for staff; no
--    authenticated mutation policy was found. Re-verify grants and policies in
--    the final migration and do not add a direct client mutation policy.
-- 6. Test single and batch cancellation, repeated cancellation, blank reason,
--    missing payment, audit rollback, negative balance, concurrent cancellation
--    and concurrent payment/expense behavior in a disposable database.
-- 7. Never use this draft as a standalone migration.
