-- RBAC for Portal Digital RT 02 RW 03.
-- This migration is committed for review on the feature branch only.
-- It has NOT been applied to the connected production database.

BEGIN;

ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_check
  CHECK (role = ANY (ARRAY['super_admin','admin','ketua_rt','bendahara','sekretaris','petugas']::text[]));

DO $$
DECLARE v_matches integer;
BEGIN
  SELECT count(*) INTO v_matches
  FROM public.user_roles ur
  JOIN public.profiles p ON p.id = ur.user_id
  WHERE ur.role = 'admin'
    AND lower(btrim(p.nama_lengkap)) IN ('dede kurniawan','melisa safitri','yusup sarnubi');
  IF v_matches <> 3 THEN
    RAISE EXCEPTION 'Pemetaan role dibatalkan: diharapkan tepat 3 akun pengurus terkonfirmasi, ditemukan %.', v_matches;
  END IF;
END;
$$;

UPDATE public.user_roles ur
SET role = CASE lower(btrim(p.nama_lengkap))
  WHEN 'dede kurniawan' THEN 'ketua_rt'
  WHEN 'melisa safitri' THEN 'bendahara'
  WHEN 'yusup sarnubi' THEN 'sekretaris'
END
FROM public.profiles p
WHERE p.id = ur.user_id
  AND ur.role = 'admin'
  AND lower(btrim(p.nama_lengkap)) IN ('dede kurniawan','melisa safitri','yusup sarnubi');

CREATE OR REPLACE FUNCTION private.has_any_role(p_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.role = ANY (p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.has_any_role(ARRAY['super_admin']::text[]); $$;

CREATE OR REPLACE FUNCTION private.is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT private.has_any_role(ARRAY['super_admin','admin','ketua_rt','bendahara','sekretaris','petugas']::text[]);
$$;

CREATE OR REPLACE FUNCTION private.can_manage_billing()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.has_any_role(ARRAY['super_admin','bendahara']::text[]); $$;

CREATE OR REPLACE FUNCTION private.can_record_payment()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.has_any_role(ARRAY['super_admin','bendahara','petugas']::text[]); $$;

CREATE OR REPLACE FUNCTION private.can_manage_cash()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.has_any_role(ARRAY['super_admin','bendahara']::text[]); $$;

CREATE OR REPLACE FUNCTION private.can_manage_family()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.has_any_role(ARRAY['super_admin','sekretaris']::text[]); $$;

CREATE OR REPLACE FUNCTION private.can_manage_announcements()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.has_any_role(ARRAY['super_admin','ketua_rt','sekretaris']::text[]); $$;

CREATE OR REPLACE FUNCTION private.can_view_exceptions()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.has_any_role(ARRAY['super_admin','ketua_rt']::text[]); $$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT ur.role FROM public.user_roles ur
  WHERE ur.user_id = (SELECT auth.uid()) LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION private.has_any_role(text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_manage_billing() TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_record_payment() TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_manage_cash() TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_manage_family() TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_manage_announcements() TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_view_exceptions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;

-- Family records: Secretary may create/update; only Super Admin may delete.
DROP POLICY IF EXISTS admin_manage_keluarga ON public.keluarga;
CREATE POLICY super_admin_manage_keluarga ON public.keluarga
  FOR ALL TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY sekretaris_insert_keluarga ON public.keluarga
  FOR INSERT TO authenticated WITH CHECK (private.has_any_role(ARRAY['sekretaris']::text[]));
CREATE POLICY sekretaris_update_keluarga ON public.keluarga
  FOR UPDATE TO authenticated
  USING (private.has_any_role(ARRAY['sekretaris']::text[]))
  WITH CHECK (private.has_any_role(ARRAY['sekretaris']::text[]));

-- Billing setup and period management: Treasurer and Super Admin.
-- Existing Super Admin-only policies remain permissive; this policy grants the
-- Treasurer the same controlled management rights for future billing setup.
CREATE POLICY billing_staff_read_jenis_iuran ON public.jenis_iuran
  FOR SELECT TO authenticated USING (private.is_staff());
CREATE POLICY billing_manage_jenis_iuran ON public.jenis_iuran
  FOR ALL TO authenticated
  USING (private.can_manage_billing())
  WITH CHECK (private.can_manage_billing());

DROP POLICY IF EXISTS admin_insert_periode_iuran ON public.periode_iuran;
DROP POLICY IF EXISTS admin_update_periode_iuran ON public.periode_iuran;
CREATE POLICY billing_insert_periode_iuran ON public.periode_iuran
  FOR INSERT TO authenticated WITH CHECK (private.can_manage_billing());
CREATE POLICY billing_update_draft_periode_iuran ON public.periode_iuran
  FOR UPDATE TO authenticated
  USING (private.can_manage_billing() AND status_periode = 'draft')
  WITH CHECK (private.can_manage_billing() AND status_periode = 'draft');

DROP POLICY IF EXISTS "Admin dapat memilih penerima saat draft" ON public.periode_iuran_penerima;
DROP POLICY IF EXISTS "Admin dapat menghapus pilihan saat draft" ON public.periode_iuran_penerima;
CREATE POLICY billing_insert_penerima_draft ON public.periode_iuran_penerima
  FOR INSERT TO authenticated
  WITH CHECK (private.can_manage_billing() AND EXISTS (
    SELECT 1 FROM public.periode_iuran p
    WHERE p.id = periode_iuran_penerima.periode_iuran_id AND p.status_periode = 'draft'
  ));
CREATE POLICY billing_delete_penerima_draft ON public.periode_iuran_penerima
  FOR DELETE TO authenticated
  USING (private.can_manage_billing() AND EXISTS (
    SELECT 1 FROM public.periode_iuran p
    WHERE p.id = periode_iuran_penerima.periode_iuran_id AND p.status_periode = 'draft'
  ));

-- Announcement management: Chair and Secretary; all staff retain read access.
DROP POLICY IF EXISTS pengumuman_staff_insert ON public.pengumuman_rt;
DROP POLICY IF EXISTS pengumuman_staff_update ON public.pengumuman_rt;
DROP POLICY IF EXISTS pengumuman_staff_delete ON public.pengumuman_rt;
CREATE POLICY pengumuman_manage_insert ON public.pengumuman_rt
  FOR INSERT TO authenticated
  WITH CHECK (private.can_manage_announcements() AND created_by = (SELECT auth.uid()));
CREATE POLICY pengumuman_manage_update ON public.pengumuman_rt
  FOR UPDATE TO authenticated
  USING (private.can_manage_announcements())
  WITH CHECK (private.can_manage_announcements());
CREATE POLICY pengumuman_manage_delete ON public.pengumuman_rt
  FOR DELETE TO authenticated USING (private.can_manage_announcements());

-- Chair may read exception data; write policies remain Super Admin-only.
DROP POLICY IF EXISTS super_admin_read_pengecualian_iuran_kk ON public.pengecualian_iuran_kk;
CREATE POLICY ketua_superadmin_read_pengecualian_iuran_kk ON public.pengecualian_iuran_kk
  FOR SELECT TO authenticated USING (private.can_view_exceptions());
DROP POLICY IF EXISTS super_admin_read_riwayat_pengecualian_iuran_kk ON public.riwayat_pengecualian_iuran_kk;
CREATE POLICY ketua_superadmin_read_riwayat_pengecualian_iuran_kk ON public.riwayat_pengecualian_iuran_kk
  FOR SELECT TO authenticated USING (private.can_view_exceptions());

CREATE OR REPLACE FUNCTION private.buat_tagihan_iuran(p_periode_iuran_id bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_periode public.periode_iuran%rowtype;
  v_total_penerima integer := 0;
  v_total_aktif integer := 0;
  v_total_tagihan integer := 0;
begin
  if auth.uid() is null or not private.can_manage_billing() then
    raise exception 'Akses ditolak. Hanya admin terdaftar yang dapat menerbitkan tagihan.';
  end if;

  select * into v_periode
  from public.periode_iuran
  where id = p_periode_iuran_id
  for update;

  if not found then raise exception 'Periode iuran tidak ditemukan.'; end if;
  if v_periode.status_periode <> 'draft' then raise exception 'Periode sudah diterbitkan atau ditutup.'; end if;
  if not exists (select 1 from public.jenis_iuran where id = v_periode.jenis_iuran_id and aktif = true) then
    raise exception 'Jenis iuran tidak aktif.';
  end if;
  if exists (select 1 from public.tagihan_iuran where periode_iuran_id = p_periode_iuran_id) then
    raise exception 'Tagihan untuk periode ini sudah pernah dibuat.';
  end if;

  lock table public.keluarga in share mode;

  if v_periode.target_penerima = 'semua_kk' then
    if exists (
      select 1 from public.pengecualian_iuran_kk e
      join public.keluarga k on k.id_kk = e.id_kk
      where k.status_hunian = 'aktif'
        and e.aktif = true
        and e.berlaku_mulai <= v_periode.tanggal_akhir
        and (e.berlaku_sampai is null or e.berlaku_sampai >= v_periode.tanggal_mulai)
        and e.jenis_perlakuan = 'nominal_khusus'
        and e.nominal_khusus > v_periode.nominal
    ) then
      raise exception 'Ada nominal khusus yang melebihi nominal iuran reguler periode ini. Perbaiki pengecualian KK sebelum menerbitkan tagihan.';
    end if;

    insert into public.tagihan_iuran (periode_iuran_id, id_kk, nominal_tagihan, tanggal_jatuh_tempo)
    select v_periode.id, k.id_kk,
      case when e.jenis_perlakuan = 'nominal_khusus' then e.nominal_khusus else v_periode.nominal end,
      v_periode.tanggal_jatuh_tempo
    from public.keluarga k
    left join lateral (
      select ex.jenis_perlakuan, ex.nominal_khusus
      from public.pengecualian_iuran_kk ex
      where ex.id_kk = k.id_kk and ex.aktif = true
        and ex.berlaku_mulai <= v_periode.tanggal_akhir
        and (ex.berlaku_sampai is null or ex.berlaku_sampai >= v_periode.tanggal_mulai)
      order by ex.berlaku_mulai desc, ex.id desc limit 1
    ) e on true
    where k.status_hunian = 'aktif' and coalesce(e.jenis_perlakuan, '') <> 'bebas_iuran';

    get diagnostics v_total_tagihan = row_count;

  elsif v_periode.target_penerima = 'kk_tertentu' then
    select count(*)::integer into v_total_penerima
    from public.periode_iuran_penerima where periode_iuran_id = p_periode_iuran_id;
    if v_total_penerima = 0 then raise exception 'Belum ada KK yang dipilih sebagai penerima.'; end if;

    select count(*)::integer into v_total_aktif
    from public.periode_iuran_penerima r
    join public.keluarga k on k.id_kk = r.id_kk
    where r.periode_iuran_id = p_periode_iuran_id and k.status_hunian = 'aktif';
    if v_total_aktif <> v_total_penerima then
      raise exception 'Ada KK penerima yang sudah tidak aktif. Periksa kembali daftar penerima.';
    end if;

    if exists (
      select 1 from public.periode_iuran_penerima r
      join public.pengecualian_iuran_kk e on e.id_kk = r.id_kk
      where r.periode_iuran_id = p_periode_iuran_id and e.aktif = true
        and e.berlaku_mulai <= v_periode.tanggal_akhir
        and (e.berlaku_sampai is null or e.berlaku_sampai >= v_periode.tanggal_mulai)
        and e.jenis_perlakuan = 'nominal_khusus' and e.nominal_khusus > v_periode.nominal
    ) then
      raise exception 'Ada nominal khusus yang melebihi nominal iuran reguler periode ini. Perbaiki pengecualian KK sebelum menerbitkan tagihan.';
    end if;

    insert into public.tagihan_iuran (periode_iuran_id, id_kk, nominal_tagihan, tanggal_jatuh_tempo)
    select v_periode.id, r.id_kk,
      case when e.jenis_perlakuan = 'nominal_khusus' then e.nominal_khusus else v_periode.nominal end,
      v_periode.tanggal_jatuh_tempo
    from public.periode_iuran_penerima r
    left join lateral (
      select ex.jenis_perlakuan, ex.nominal_khusus
      from public.pengecualian_iuran_kk ex
      where ex.id_kk = r.id_kk and ex.aktif = true
        and ex.berlaku_mulai <= v_periode.tanggal_akhir
        and (ex.berlaku_sampai is null or ex.berlaku_sampai >= v_periode.tanggal_mulai)
      order by ex.berlaku_mulai desc, ex.id desc limit 1
    ) e on true
    where r.periode_iuran_id = p_periode_iuran_id and coalesce(e.jenis_perlakuan, '') <> 'bebas_iuran';

    get diagnostics v_total_tagihan = row_count;
  else
    raise exception 'Target penerima tidak valid.';
  end if;

  if v_total_tagihan = 0 then raise exception 'Tidak ada KK yang memenuhi syarat untuk dibuatkan tagihan.'; end if;
  update public.periode_iuran set status_periode = 'diterbitkan' where id = p_periode_iuran_id;
  return v_total_tagihan;
end;
$function$;


CREATE OR REPLACE FUNCTION private.catat_pembayaran_iuran(p_tagihan_iuran_id bigint, p_nominal_bayar numeric, p_metode_pembayaran text DEFAULT 'tunai'::text, p_nomor_bukti text DEFAULT NULL::text, p_catatan text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_nominal_tagihan numeric(14,2);
  v_status_tagihan text;
  v_status_periode text;
  v_total_terbayar numeric(14,2);
  v_pembayaran_id bigint;
begin
  if auth.uid() is null or not private.can_record_payment() then
    raise exception 'Akses ditolak. Hanya admin terdaftar yang dapat mencatat pembayaran.';
  end if;

  if p_nominal_bayar is null or p_nominal_bayar <= 0 then
    raise exception 'Nominal pembayaran harus lebih dari nol.';
  end if;

  if p_metode_pembayaran is distinct from 'tunai' then
    raise exception 'Pembayaran satuan hanya mendukung tunai. Gunakan pembayaran gabungan untuk transfer atau QRIS.';
  end if;

  select t.nominal_tagihan,t.status_tagihan,p.status_periode
    into v_nominal_tagihan,v_status_tagihan,v_status_periode
  from public.tagihan_iuran t
  join public.periode_iuran p on p.id=t.periode_iuran_id
  where t.id=p_tagihan_iuran_id
  for update of t;

  if not found then raise exception 'Tagihan tidak ditemukan.'; end if;
  if v_status_tagihan <> 'aktif' then raise exception 'Tagihan tidak aktif.'; end if;
  if v_status_periode not in ('diterbitkan','ditutup') then raise exception 'Periode belum diterbitkan.'; end if;

  select coalesce(sum(x.nominal_bayar),0)
    into v_total_terbayar
  from (
    select pi.nominal_bayar
    from public.pembayaran_iuran pi
    where pi.tagihan_iuran_id=p_tagihan_iuran_id
      and pi.status_pembayaran='tercatat'
    union all
    select d.nominal_bayar
    from public.pembayaran_iuran_batch_detail d
    join public.pembayaran_iuran_batch b on b.id=d.pembayaran_batch_id
    where d.tagihan_iuran_id=p_tagihan_iuran_id
      and b.status_pembayaran='tercatat'
  ) x;

  if v_total_terbayar + p_nominal_bayar > v_nominal_tagihan then
    raise exception 'Pembayaran melebihi sisa tagihan. Sisa tagihan: %',
      v_nominal_tagihan-v_total_terbayar;
  end if;

  insert into public.pembayaran_iuran (
    tagihan_iuran_id,nominal_bayar,metode_pembayaran,nomor_bukti,catatan,created_by
  ) values (
    p_tagihan_iuran_id,p_nominal_bayar,'tunai',p_nomor_bukti,p_catatan,auth.uid()
  ) returning id into v_pembayaran_id;

  return v_pembayaran_id;
end;
$function$;


CREATE OR REPLACE FUNCTION private.catat_pembayaran_iuran_batch(p_items jsonb, p_metode_pembayaran text, p_catatan text, p_tanggal_bayar date)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user uuid;
  v_batch_id bigint;
  v_total numeric(14,2) := 0;
  v_kk_id bigint;
  v_item jsonb;
  v_tagihan_id bigint;
  v_nominal numeric(14,2);
  v_nominal_tagihan numeric(14,2);
  v_status_tagihan text;
  v_status_periode text;
  v_terbayar numeric(14,2);
  v_count integer := 0;
  v_nomor_kwitansi text;
BEGIN
  v_user := auth.uid();
  IF v_user IS NULL OR NOT private.can_record_payment() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  END IF;

  IF p_tanggal_bayar IS NULL OR p_tanggal_bayar < DATE '2027-01-01' THEN
    RAISE EXCEPTION 'Tanggal pembayaran minimal 1 Januari 2027.';
  END IF;

  IF p_metode_pembayaran NOT IN ('tunai','transfer','qris') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak valid.';
  END IF;

  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Pilih minimal satu tagihan untuk dibayar.';
  END IF;

  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Maksimal 100 tagihan dalam satu pembayaran.';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_tagihan_id := (v_item->>'tagihan_iuran_id')::bigint;
    v_nominal := (v_item->>'nominal_bayar')::numeric;

    IF v_tagihan_id IS NULL OR v_nominal IS NULL OR v_nominal <= 0 THEN
      RAISE EXCEPTION 'Rincian tagihan atau nominal pembayaran tidak valid.';
    END IF;

    SELECT t.nominal_tagihan, t.status_tagihan, p.status_periode, t.id_kk
      INTO v_nominal_tagihan, v_status_tagihan, v_status_periode, v_kk_id
    FROM public.tagihan_iuran t
    JOIN public.periode_iuran p ON p.id = t.periode_iuran_id
    WHERE t.id = v_tagihan_id
    FOR UPDATE OF t;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.', v_tagihan_id;
    END IF;
    IF v_status_tagihan <> 'aktif' THEN
      RAISE EXCEPTION 'Tagihan ID % tidak aktif.', v_tagihan_id;
    END IF;
    IF v_status_periode NOT IN ('diterbitkan','ditutup') THEN
      RAISE EXCEPTION 'Periode tagihan ID % belum diterbitkan.', v_tagihan_id;
    END IF;

    IF v_count = 0 THEN
      PERFORM set_config('app.payment_batch_kk', v_kk_id::text, true);
    ELSIF current_setting('app.payment_batch_kk', true) IS DISTINCT FROM v_kk_id::text THEN
      RAISE EXCEPTION 'Satu kwitansi hanya dapat memuat tagihan milik satu KK.';
    END IF;

    SELECT coalesce(sum(x.nominal_bayar),0)
      INTO v_terbayar
    FROM (
      SELECT pi.nominal_bayar
      FROM public.pembayaran_iuran pi
      WHERE pi.tagihan_iuran_id = v_tagihan_id
        AND pi.status_pembayaran = 'tercatat'
      UNION ALL
      SELECT d.nominal_bayar
      FROM public.pembayaran_iuran_batch_detail d
      JOIN public.pembayaran_iuran_batch b ON b.id = d.pembayaran_batch_id
      WHERE d.tagihan_iuran_id = v_tagihan_id
        AND b.status_pembayaran = 'tercatat'
    ) x;

    IF v_terbayar + v_nominal > v_nominal_tagihan THEN
      RAISE EXCEPTION 'Pembayaran untuk tagihan ID % melebihi sisa tagihan Rp %.',
        v_tagihan_id, (v_nominal_tagihan - v_terbayar);
    END IF;

    IF EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_items) e
      WHERE (e->>'tagihan_iuran_id')::bigint = v_tagihan_id
      GROUP BY (e->>'tagihan_iuran_id')::bigint
      HAVING count(*) > 1
    ) THEN
      RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
    END IF;

    v_total := v_total + v_nominal;
    v_count := v_count + 1;
  END LOOP;

  v_nomor_kwitansi := 'KWT-' ||
    to_char(now() AT TIME ZONE 'Asia/Jakarta','YYYYMM') || '-' ||
    lpad(nextval('public.pembayaran_iuran_kwitansi_seq')::text,6,'0');

  INSERT INTO public.pembayaran_iuran_batch (
    tanggal_bayar, total_nominal, metode_pembayaran, nomor_kwitansi, catatan, created_by
  ) VALUES (
    p_tanggal_bayar::timestamp AT TIME ZONE 'Asia/Jakarta',
    v_total, p_metode_pembayaran, v_nomor_kwitansi, p_catatan, v_user
  ) RETURNING id INTO v_batch_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    INSERT INTO public.pembayaran_iuran_batch_detail (
      pembayaran_batch_id, tagihan_iuran_id, nominal_bayar
    ) VALUES (
      v_batch_id,
      (v_item->>'tagihan_iuran_id')::bigint,
      (v_item->>'nominal_bayar')::numeric
    );
  END LOOP;

  INSERT INTO public.transaksi_kas (
    kategori_id, jenis_transaksi, tanggal_transaksi, nominal,
    metode_pembayaran, keterangan, pembayaran_iuran_batch_id, created_by
  )
  SELECT
    ji.kategori_kas_id,
    'pemasukan',
    p_tanggal_bayar,
    sum(d.nominal_bayar),
    p_metode_pembayaran,
    'Pembayaran gabungan kwitansi ' || v_nomor_kwitansi ||
      ' · ' || kk.nama_kategori,
    v_batch_id,
    v_user
  FROM public.pembayaran_iuran_batch_detail d
  JOIN public.tagihan_iuran ti ON ti.id = d.tagihan_iuran_id
  JOIN public.periode_iuran pi ON pi.id = ti.periode_iuran_id
  JOIN public.jenis_iuran ji ON ji.id = pi.jenis_iuran_id
  JOIN public.kategori_kas kk ON kk.id = ji.kategori_kas_id
  WHERE d.pembayaran_batch_id = v_batch_id
    AND kk.aktif = true
    AND kk.jenis_transaksi = 'pemasukan'
  GROUP BY ji.kategori_kas_id, kk.nama_kategori;

  IF NOT EXISTS (
    SELECT 1 FROM public.transaksi_kas WHERE pembayaran_iuran_batch_id = v_batch_id
  ) THEN
    RAISE EXCEPTION 'Transaksi Buku Kas gagal dibuat dari pembayaran.';
  END IF;

  RETURN v_batch_id;
END;
$function$;


CREATE OR REPLACE FUNCTION private.catat_transaksi_kas(p_kategori_id bigint, p_jenis_transaksi text, p_nominal numeric, p_tanggal date DEFAULT CURRENT_DATE, p_metode_pembayaran text DEFAULT NULL::text, p_keterangan text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_jenis_kategori text;
  v_kode_kategori text;
  v_kategori_aktif boolean;
  v_transaksi_id bigint;
  v_tanggal date := coalesce(p_tanggal, current_date);
begin
  if auth.uid() is null or not private.can_manage_cash() then
    raise exception 'Akses ditolak.';
  end if;

  if p_nominal is null or p_nominal <= 0 then
    raise exception 'Nominal harus lebih dari nol.';
  end if;

  if p_jenis_transaksi not in ('pemasukan','pengeluaran','saldo_awal') then
    raise exception 'Jenis transaksi tidak valid.';
  end if;

  if v_tanggal < date '2027-01-01' then
    raise exception 'Transaksi operasional RT dimulai Januari 2027.';
  end if;

  if p_metode_pembayaran is not null
     and p_metode_pembayaran not in ('tunai','transfer','qris') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;

  if nullif(trim(coalesce(p_keterangan,'')), '') is null then
    raise exception 'Keterangan transaksi wajib diisi.';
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

  insert into public.transaksi_kas (
    kategori_id,jenis_transaksi,tanggal_transaksi,nominal,
    metode_pembayaran,keterangan,created_by
  ) values (
    p_kategori_id,p_jenis_transaksi,v_tanggal,p_nominal,
    p_metode_pembayaran,trim(p_keterangan),auth.uid()
  )
  returning id into v_transaksi_id;

  return v_transaksi_id;
end;
$function$;


CREATE OR REPLACE FUNCTION private.tutup_periode_iuran(p_periode_iuran_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_status text;
BEGIN
  IF auth.uid() IS NULL OR NOT private.can_manage_billing() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya admin terdaftar yang dapat menutup periode.';
  END IF;

  SELECT status_periode
  INTO v_status
  FROM public.periode_iuran
  WHERE id = p_periode_iuran_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Periode iuran tidak ditemukan.';
  END IF;

  IF v_status <> 'diterbitkan' THEN
    RAISE EXCEPTION 'Hanya periode yang sudah diterbitkan yang dapat ditutup.';
  END IF;

  UPDATE public.periode_iuran
  SET status_periode = 'ditutup'
  WHERE id = p_periode_iuran_id;

  RETURN true;
END;
$function$;


-- Cash book is readable by the Chair, Treasurer, Secretary, and Super Admin.
-- Petugas and legacy admin must not gain cash visibility merely from being staff.
CREATE OR REPLACE FUNCTION private.can_view_cash()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$ SELECT private.has_any_role(ARRAY['super_admin','ketua_rt','bendahara','sekretaris']::text[]); $function$;

GRANT EXECUTE ON FUNCTION private.can_view_cash() TO authenticated;

DROP POLICY IF EXISTS admin_baca_kategori_kas ON public.kategori_kas;
CREATE POLICY pengurus_baca_kategori_kas ON public.kategori_kas
  FOR SELECT TO authenticated USING (private.can_view_cash());

DROP POLICY IF EXISTS admin_baca_transaksi_kas ON public.transaksi_kas;
CREATE POLICY pengurus_baca_transaksi_kas ON public.transaksi_kas
  FOR SELECT TO authenticated USING (private.can_view_cash());


COMMIT;
