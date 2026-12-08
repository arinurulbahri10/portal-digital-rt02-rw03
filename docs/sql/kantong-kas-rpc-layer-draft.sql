-- DRAFT ONLY — NOT APPLY-READY / DO NOT RUN IN PRODUCTION
-- RPC layer proposal for the four-pocket cash system.
-- Depends on docs/sql/kantong-kas-schema-foundation-draft.sql.
-- Reviewed against live function bodies and constraints on 2026-12-08.
--
-- IMPORTANT:
-- 1. This is a review artifact only; it has NOT been executed.
-- 2. Payment insert/cancellation triggers MUST be upgraded to acquire the SAME
--    kantong_kas row lock before this RPC layer is enabled.
-- 3. All balance-changing paths must lock the pocket row before reading balance.
-- 4. Existing transactions with kantong_kas_id NULL remain unallocated.
-- 5. No category master records are inserted, renamed, or deleted here.

begin;

-- ---------------------------------------------------------------------------
-- A. Shared balance calculator. Caller must already hold FOR UPDATE lock on
--    the corresponding kantong_kas row. Transfer rows never count as income.
-- ---------------------------------------------------------------------------
create or replace function private.hitung_saldo_kantong_terkunci(p_kantong_id bigint)
returns numeric
language sql
volatile
security definer
set search_path = ''
as $function$
  select
    coalesce(sum(t.nominal) filter (
      where t.status_transaksi='tercatat' and t.jenis_transaksi='saldo_awal'
    ),0)
    + coalesce(sum(t.nominal) filter (
      where t.status_transaksi='tercatat' and t.jenis_transaksi='pemasukan'
    ),0)
    - coalesce(sum(t.nominal) filter (
      where t.status_transaksi='tercatat' and t.jenis_transaksi='pengeluaran'
    ),0)
    + coalesce((
      select sum(x.nominal) from public.transfer_kas x
      where x.kantong_tujuan_id=p_kantong_id and x.status_transfer='tercatat'
    ),0)
    - coalesce((
      select sum(x.nominal) from public.transfer_kas x
      where x.kantong_asal_id=p_kantong_id and x.status_transfer='tercatat'
    ),0)
  from public.transaksi_kas t
  where t.kantong_kas_id=p_kantong_id;
$function$;

revoke all on function private.hitung_saldo_kantong_terkunci(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- B. Helper to acquire a pocket lock and validate that the pocket is active.
--    It intentionally does not calculate a balance before acquiring the lock.
-- ---------------------------------------------------------------------------
create or replace function private.kunci_kantong_kas(p_kantong_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_aktif boolean;
begin
  select aktif into v_aktif
  from public.kantong_kas
  where id=p_kantong_id
  for update;

  if not found or not v_aktif then
    raise exception 'Kantong kas tidak ditemukan atau tidak aktif.';
  end if;
end;
$function$;

revoke all on function private.kunci_kantong_kas(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- C. Manual transaction RPC. This replaces the current six-argument client
--    call with a pocket-aware RPC. Keep the old public RPC disabled/retired
--    only after frontend migration and regression tests are complete.
-- ---------------------------------------------------------------------------
create or replace function private.catat_transaksi_kas_ke_kantong(
  p_kantong_kas_id bigint,
  p_kategori_id bigint,
  p_jenis_transaksi text,
  p_nominal numeric,
  p_tanggal date,
  p_metode_pembayaran text,
  p_keterangan text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_jenis_kategori text;
  v_kode_kategori text;
  v_kategori_aktif boolean;
  v_saldo numeric;
  v_kode_kantong text;
  v_transaksi_id bigint;
begin
  if auth.uid() is null or not private.is_staff() then
    raise exception 'Akses ditolak.';
  end if;

  if p_nominal is null or p_nominal <= 0 then
    raise exception 'Nominal harus lebih dari nol.';
  end if;
  if p_tanggal is null or p_tanggal < date '2026-12-01' then
    raise exception 'Tanggal transaksi uji minimal 1 Desember 2026; transaksi operasional dimulai 1 Januari 2027.';
  end if;
  if p_jenis_transaksi not in ('pemasukan','pengeluaran','saldo_awal') then
    raise exception 'Jenis transaksi tidak valid.';
  end if;
  if p_metode_pembayaran is not null
     and p_metode_pembayaran not in ('tunai','transfer','qris') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;
  if nullif(trim(coalesce(p_keterangan,'')),'') is null then
    raise exception 'Keterangan transaksi wajib diisi.';
  end if;

  -- Lock the pocket first; all other write paths must use this same lock.
  perform private.kunci_kantong_kas(p_kantong_kas_id);

  select kode_kantong into v_kode_kantong
  from public.kantong_kas where id=p_kantong_kas_id;

  if p_jenis_transaksi='pemasukan' and v_kode_kantong='IURAN_WARGA' then
    raise exception 'Pemasukan Kas Iuran Warga berasal otomatis dari pembayaran iuran.';
  end if;

  select jenis_transaksi,kode_kategori,aktif
    into v_jenis_kategori,v_kode_kategori,v_kategori_aktif
  from public.kategori_kas
  where id=p_kategori_id
  for share;

  if not found or not v_kategori_aktif then
    raise exception 'Kategori tidak ditemukan atau tidak aktif.';
  end if;
  if v_jenis_kategori <> p_jenis_transaksi then
    raise exception 'Jenis transaksi tidak sesuai kategori.';
  end if;
  if v_kode_kategori='PEMASUKAN-IURAN' then
    raise exception 'Pemasukan iuran dicatat otomatis dari pembayaran.';
  end if;
  if p_jenis_transaksi='saldo_awal' and not private.is_admin() then
    raise exception 'Hanya Super Admin yang boleh mencatat saldo awal.';
  end if;

  if p_jenis_transaksi='pengeluaran' then
    v_saldo := private.hitung_saldo_kantong_terkunci(p_kantong_kas_id);
    if v_saldo < p_nominal then
      raise exception 'Saldo kantong tidak mencukupi. Saldo tersedia: %',v_saldo;
    end if;
  end if;

  insert into public.transaksi_kas (
    kantong_kas_id,kategori_id,jenis_transaksi,tanggal_transaksi,nominal,
    metode_pembayaran,keterangan,created_by
  ) values (
    p_kantong_kas_id,p_kategori_id,p_jenis_transaksi,p_tanggal,p_nominal,
    p_metode_pembayaran,trim(p_keterangan),auth.uid()
  ) returning id into v_transaksi_id;

  return v_transaksi_id;
end;
$function$;

-- ---------------------------------------------------------------------------
-- D. Atomic transfer RPC. Locks both pocket rows in ascending ID order,
--    preventing deadlocks between opposite-direction transfers.
-- ---------------------------------------------------------------------------
create or replace function private.transfer_kas_antar_kantong(
  p_kantong_asal_id bigint,
  p_kantong_tujuan_id bigint,
  p_nominal numeric,
  p_tanggal date,
  p_keterangan text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id bigint;
  v_saldo numeric;
  v_lock_id bigint;
  v_aktif boolean;
  v_user uuid;
begin
  v_user := auth.uid();
  if v_user is null or not private.is_staff() then
    raise exception 'Akses ditolak.';
  end if;
  if p_kantong_asal_id is null or p_kantong_tujuan_id is null
     or p_kantong_asal_id=p_kantong_tujuan_id then
    raise exception 'Kantong asal dan tujuan harus berbeda.';
  end if;
  if p_nominal is null or p_nominal <= 0 then
    raise exception 'Nominal transfer harus lebih dari nol.';
  end if;
  if p_tanggal is null or p_tanggal < date '2026-12-01' then
    raise exception 'Tanggal transfer uji minimal 1 Desember 2026; transfer operasional dimulai 1 Januari 2027.';
  end if;
  if nullif(trim(coalesce(p_keterangan,'')),'') is null then
    raise exception 'Keterangan transfer wajib diisi.';
  end if;

  -- Deterministic lock order: always lock the smaller ID first.
  for v_lock_id in
    select id
    from public.kantong_kas
    where id in (p_kantong_asal_id,p_kantong_tujuan_id)
    order by id
    for update
  loop
    select aktif into v_aktif from public.kantong_kas where id=v_lock_id;
    if not found or not v_aktif then
      raise exception 'Salah satu kantong tidak ditemukan atau tidak aktif.';
    end if;
  end loop;

  if (select count(*) from public.kantong_kas
      where id in (p_kantong_asal_id,p_kantong_tujuan_id) and aktif) <> 2 then
    raise exception 'Kantong asal/tujuan tidak valid.';
  end if;

  v_saldo := private.hitung_saldo_kantong_terkunci(p_kantong_asal_id);
  if v_saldo < p_nominal then
    raise exception 'Saldo kantong asal tidak mencukupi. Saldo tersedia: %',v_saldo;
  end if;

  insert into public.transfer_kas (
    kantong_asal_id,kantong_tujuan_id,tanggal_transfer,nominal,keterangan,created_by
  ) values (
    p_kantong_asal_id,p_kantong_tujuan_id,p_tanggal,p_nominal,
    trim(p_keterangan),v_user
  ) returning id into v_id;

  -- Financial transfers are auditable events, not income/expense rows.
  insert into public.audit_logs(
    user_id,aktivitas,nama_tabel,data_id,keterangan
  ) values (
    v_user,
    'Transfer antar kantong kas',
    'transfer_kas',
    v_id::text,
    jsonb_build_object(
      'kantong_asal_id',p_kantong_asal_id,
      'kantong_tujuan_id',p_kantong_tujuan_id,
      'nominal',p_nominal,
      'tanggal',p_tanggal,
      'keterangan',trim(p_keterangan)
    )::text
  );

  return v_id;
end;
$function$;

-- Public wrappers are the only client-callable entry points.
create or replace function public.catat_transaksi_kas_ke_kantong(
  p_kantong_kas_id bigint,
  p_kategori_id bigint,
  p_jenis_transaksi text,
  p_nominal numeric,
  p_tanggal date,
  p_metode_pembayaran text,
  p_keterangan text
)
returns bigint
language sql
security definer
set search_path = ''
as $function$
  select private.catat_transaksi_kas_ke_kantong(
    p_kantong_kas_id,p_kategori_id,p_jenis_transaksi,p_nominal,
    p_tanggal,p_metode_pembayaran,p_keterangan
  );
$function$;

create or replace function public.transfer_kas_antar_kantong(
  p_kantong_asal_id bigint,
  p_kantong_tujuan_id bigint,
  p_nominal numeric,
  p_tanggal date,
  p_keterangan text
)
returns bigint
language sql
security definer
set search_path = ''
as $function$
  select private.transfer_kas_antar_kantong(
    p_kantong_asal_id,p_kantong_tujuan_id,p_nominal,p_tanggal,p_keterangan
  );
$function$;

revoke all on function public.catat_transaksi_kas_ke_kantong(bigint,bigint,text,numeric,date,text,text) from public,anon;
revoke all on function public.transfer_kas_antar_kantong(bigint,bigint,numeric,date,text) from public,anon;
grant execute on function public.catat_transaksi_kas_ke_kantong(bigint,bigint,text,numeric,date,text,text) to authenticated;
grant execute on function public.transfer_kas_antar_kantong(bigint,bigint,numeric,date,text) to authenticated;
revoke all on function private.catat_transaksi_kas_ke_kantong(bigint,bigint,text,numeric,date,text,text) from public,anon,authenticated;
revoke all on function private.transfer_kas_antar_kantong(bigint,bigint,numeric,date,text) from public,anon,authenticated;

-- SECURITY DEFINER owners must bypass RLS for controlled writes; verify the
-- migration runner is permitted to assign ownership to postgres.
alter function private.hitung_saldo_kantong_terkunci(bigint) owner to postgres;
alter function private.kunci_kantong_kas(bigint) owner to postgres;
alter function private.catat_transaksi_kas_ke_kantong(bigint,bigint,text,numeric,date,text,text) owner to postgres;
alter function private.transfer_kas_antar_kantong(bigint,bigint,numeric,date,text) owner to postgres;
alter function public.catat_transaksi_kas_ke_kantong(bigint,bigint,text,numeric,date,text,text) owner to postgres;
alter function public.transfer_kas_antar_kantong(bigint,bigint,numeric,date,text) owner to postgres;

commit;

-- ---------------------------------------------------------------------------
-- E. NOT IMPLEMENTED IN THIS DRAFT — REQUIRED BEFORE APPLY:
-- 1. Modify both payment INSERT triggers to lock IURAN_WARGA and set
--    transaksi_kas.kantong_kas_id automatically.
-- 2. Modify both cancellation triggers to lock IURAN_WARGA before changing
--    linked cash status. Option B: cancellation is allowed to create a
--    negative pocket balance; never delete the linked cash row.
-- 3. Add alasan_pembatalan to both payment tables and cancellation RPCs that
--    require a non-empty reason and perform status update + audit atomically.
-- 4. Insert audit_logs row using confirmed columns:
--    user_id, aktivitas, nama_tabel, data_id (text), keterangan.
-- 5. Ensure payment-trigger lock acquisition uses the same kantong_kas row
--    lock as manual spending and transfers. Otherwise overspending races remain.
-- 6. Validate and lock payment records before cancellation; prevent repeated
--    cancellation and direct client status changes.
-- 7. Review the legacy public/private RPC ACLs before retiring old signatures.
-- 8. Audit the exact trigger ordering and all transaction entry points.
-- 9. Test concurrent expense/transfer/payment/cancellation behavior in an
--    isolated disposable database, including rollback and negative-balance cases.
-- 10. Frontend must call the new public RPCs; no direct table writes.
