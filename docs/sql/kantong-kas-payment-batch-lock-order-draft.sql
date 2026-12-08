-- DRAFT ONLY — NOT APPLY-READY. Replaces the existing private batch payment
-- RPC overloads to lock all tagihan rows in ascending ID order before
-- validating payment amounts. Prevents deadlocks caused by opposite JSON order.
-- Derived from live function definitions read-only on 2026-12-08.
-- This is not executed against Supabase.

begin;

CREATE OR REPLACE FUNCTION private.catat_pembayaran_iuran_batch(p_items jsonb, p_metode_pembayaran text DEFAULT 'tunai'::text, p_catatan text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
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
begin
  v_user := auth.uid();
  if v_user is null or not private.is_staff() then
    raise exception 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  end if;

  if p_metode_pembayaran not in ('tunai','transfer','qris') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;

  if p_items is null or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Rincian pembayaran harus berupa daftar tagihan.';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Pilih minimal satu tagihan untuk dibayar.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where jsonb_typeof(e) is distinct from 'object'
       or coalesce(e->>'tagihan_iuran_id','') !~ '^[1-9][0-9]*

  if jsonb_array_length(p_items) > 100 then
    raise exception 'Maksimal 100 tagihan dalam satu pembayaran.';
  end if;

  -- Validate IDs and reject duplicates before taking any row locks.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    group by (e->>'tagihan_iuran_id')::bigint
    having count(*) > 1
  ) then
    raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  end if;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  for v_tagihan_id in
    select (e->>'tagihan_iuran_id')::bigint
    from jsonb_array_elements(p_items) e
    order by (e->>'tagihan_iuran_id')::bigint
  loop
    perform 1 from public.tagihan_iuran t
    where t.id=v_tagihan_id
    for update;
    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_tagihan_id := (v_item->>'tagihan_iuran_id')::bigint;
    v_nominal := (v_item->>'nominal_bayar')::numeric;

    if v_tagihan_id is null or v_nominal is null or v_nominal <= 0 then
      raise exception 'Rincian tagihan atau nominal pembayaran tidak valid.';
    end if;

    select t.nominal_tagihan, t.status_tagihan, p.status_periode, t.id_kk
      into v_nominal_tagihan, v_status_tagihan, v_status_periode, v_kk_id
    from public.tagihan_iuran t
    join public.periode_iuran p on p.id = t.periode_iuran_id
    where t.id = v_tagihan_id
    for update of t;

    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.', v_tagihan_id;
    end if;

    if v_status_tagihan <> 'aktif' then
      raise exception 'Tagihan ID % tidak aktif.', v_tagihan_id;
    end if;

    if v_status_periode not in ('diterbitkan','ditutup') then
      raise exception 'Periode tagihan ID % belum diterbitkan.', v_tagihan_id;
    end if;

    if v_count = 0 then
      perform set_config('app.payment_batch_kk', v_kk_id::text, true);
    elsif current_setting('app.payment_batch_kk', true) is distinct from v_kk_id::text then
      raise exception 'Satu kwitansi hanya dapat memuat tagihan milik satu KK.';
    end if;

    select coalesce(sum(x.nominal_bayar),0)
      into v_terbayar
    from (
      select pi.nominal_bayar
      from public.pembayaran_iuran pi
      where pi.tagihan_iuran_id = v_tagihan_id
        and pi.status_pembayaran = 'tercatat'
      union all
      select d.nominal_bayar
      from public.pembayaran_iuran_batch_detail d
      join public.pembayaran_iuran_batch b on b.id = d.pembayaran_batch_id
      where d.tagihan_iuran_id = v_tagihan_id
        and b.status_pembayaran = 'tercatat'
    ) x;

    if v_terbayar + v_nominal > v_nominal_tagihan then
      raise exception 'Pembayaran untuk tagihan ID % melebihi sisa tagihan Rp %.',
        v_tagihan_id, (v_nominal_tagihan - v_terbayar);
    end if;

    v_total := v_total + v_nominal;
    v_count := v_count + 1;
  end loop;

  v_nomor_kwitansi := 'KWT-' ||
    to_char(now() at time zone 'Asia/Jakarta','YYYYMM') || '-' ||
    lpad(nextval('public.pembayaran_iuran_kwitansi_seq')::text,6,'0');

  insert into public.pembayaran_iuran_batch (
    total_nominal, metode_pembayaran, nomor_kwitansi, catatan, created_by
  ) values (
    v_total, p_metode_pembayaran, v_nomor_kwitansi, p_catatan, v_user
  ) returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.pembayaran_iuran_batch_detail (
      pembayaran_batch_id, tagihan_iuran_id, nominal_bayar
    ) values (
      v_batch_id,
      (v_item->>'tagihan_iuran_id')::bigint,
      (v_item->>'nominal_bayar')::numeric
    );
  end loop;

  return v_batch_id;
end;
$function$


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
  IF v_user IS NULL OR NOT private.is_staff() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  END IF;

  IF p_tanggal_bayar IS NULL OR p_tanggal_bayar < DATE '2026-12-01' THEN
    RAISE EXCEPTION 'Tanggal pembayaran uji minimal 1 Desember 2026; pembayaran operasional dimulai 1 Januari 2027.';
  END IF;

  IF p_metode_pembayaran NOT IN ('tunai','transfer','qris') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak valid.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Rincian pembayaran harus berupa daftar tagihan.';
  END IF;
  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Pilih minimal satu tagihan untuk dibayar.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    WHERE jsonb_typeof(e) IS DISTINCT FROM 'object'
       OR coalesce(e->>'tagihan_iuran_id','') !~ '^[1-9][0-9]*

  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Maksimal 100 tagihan dalam satu pembayaran.';
  END IF;

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;

       or coalesce(e->>'nominal_bayar','') !~ '^[0-9]+(\.[0-9]{1,2})?

  if jsonb_array_length(p_items) > 100 then
    raise exception 'Maksimal 100 tagihan dalam satu pembayaran.';
  end if;

  -- Validate IDs and reject duplicates before taking any row locks.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    group by (e->>'tagihan_iuran_id')::bigint
    having count(*) > 1
  ) then
    raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  end if;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  for v_tagihan_id in
    select (e->>'tagihan_iuran_id')::bigint
    from jsonb_array_elements(p_items) e
    order by (e->>'tagihan_iuran_id')::bigint
  loop
    perform 1 from public.tagihan_iuran t
    where t.id=v_tagihan_id
    for update;
    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_tagihan_id := (v_item->>'tagihan_iuran_id')::bigint;
    v_nominal := (v_item->>'nominal_bayar')::numeric;

    if v_tagihan_id is null or v_nominal is null or v_nominal <= 0 then
      raise exception 'Rincian tagihan atau nominal pembayaran tidak valid.';
    end if;

    select t.nominal_tagihan, t.status_tagihan, p.status_periode, t.id_kk
      into v_nominal_tagihan, v_status_tagihan, v_status_periode, v_kk_id
    from public.tagihan_iuran t
    join public.periode_iuran p on p.id = t.periode_iuran_id
    where t.id = v_tagihan_id
    for update of t;

    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.', v_tagihan_id;
    end if;

    if v_status_tagihan <> 'aktif' then
      raise exception 'Tagihan ID % tidak aktif.', v_tagihan_id;
    end if;

    if v_status_periode not in ('diterbitkan','ditutup') then
      raise exception 'Periode tagihan ID % belum diterbitkan.', v_tagihan_id;
    end if;

    if v_count = 0 then
      perform set_config('app.payment_batch_kk', v_kk_id::text, true);
    elsif current_setting('app.payment_batch_kk', true) is distinct from v_kk_id::text then
      raise exception 'Satu kwitansi hanya dapat memuat tagihan milik satu KK.';
    end if;

    select coalesce(sum(x.nominal_bayar),0)
      into v_terbayar
    from (
      select pi.nominal_bayar
      from public.pembayaran_iuran pi
      where pi.tagihan_iuran_id = v_tagihan_id
        and pi.status_pembayaran = 'tercatat'
      union all
      select d.nominal_bayar
      from public.pembayaran_iuran_batch_detail d
      join public.pembayaran_iuran_batch b on b.id = d.pembayaran_batch_id
      where d.tagihan_iuran_id = v_tagihan_id
        and b.status_pembayaran = 'tercatat'
    ) x;

    if v_terbayar + v_nominal > v_nominal_tagihan then
      raise exception 'Pembayaran untuk tagihan ID % melebihi sisa tagihan Rp %.',
        v_tagihan_id, (v_nominal_tagihan - v_terbayar);
    end if;

    if exists (
      select 1 from jsonb_array_elements(p_items) e
      where (e->>'tagihan_iuran_id')::bigint = v_tagihan_id
      group by (e->>'tagihan_iuran_id')::bigint
      having count(*) > 1
    ) then
      raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
    end if;

    v_total := v_total + v_nominal;
    v_count := v_count + 1;
  end loop;

  v_nomor_kwitansi := 'KWT-' ||
    to_char(now() at time zone 'Asia/Jakarta','YYYYMM') || '-' ||
    lpad(nextval('public.pembayaran_iuran_kwitansi_seq')::text,6,'0');

  insert into public.pembayaran_iuran_batch (
    total_nominal, metode_pembayaran, nomor_kwitansi, catatan, created_by
  ) values (
    v_total, p_metode_pembayaran, v_nomor_kwitansi, p_catatan, v_user
  ) returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.pembayaran_iuran_batch_detail (
      pembayaran_batch_id, tagihan_iuran_id, nominal_bayar
    ) values (
      v_batch_id,
      (v_item->>'tagihan_iuran_id')::bigint,
      (v_item->>'nominal_bayar')::numeric
    );
  end loop;

  return v_batch_id;
end;
$function$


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
  IF v_user IS NULL OR NOT private.is_staff() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  END IF;

  IF p_tanggal_bayar IS NULL OR p_tanggal_bayar < DATE '2026-12-01' THEN
    RAISE EXCEPTION 'Tanggal pembayaran uji minimal 1 Desember 2026; pembayaran operasional dimulai 1 Januari 2027.';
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

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;

  ) then
    raise exception 'Setiap rincian wajib memiliki ID tagihan dan nominal angka yang valid.';
  end if;

  if jsonb_array_length(p_items) > 100 then
    raise exception 'Maksimal 100 tagihan dalam satu pembayaran.';
  end if;

  -- Validate IDs and reject duplicates before taking any row locks.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    group by (e->>'tagihan_iuran_id')::bigint
    having count(*) > 1
  ) then
    raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  end if;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  for v_tagihan_id in
    select (e->>'tagihan_iuran_id')::bigint
    from jsonb_array_elements(p_items) e
    order by (e->>'tagihan_iuran_id')::bigint
  loop
    perform 1 from public.tagihan_iuran t
    where t.id=v_tagihan_id
    for update;
    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_tagihan_id := (v_item->>'tagihan_iuran_id')::bigint;
    v_nominal := (v_item->>'nominal_bayar')::numeric;

    if v_tagihan_id is null or v_nominal is null or v_nominal <= 0 then
      raise exception 'Rincian tagihan atau nominal pembayaran tidak valid.';
    end if;

    select t.nominal_tagihan, t.status_tagihan, p.status_periode, t.id_kk
      into v_nominal_tagihan, v_status_tagihan, v_status_periode, v_kk_id
    from public.tagihan_iuran t
    join public.periode_iuran p on p.id = t.periode_iuran_id
    where t.id = v_tagihan_id
    for update of t;

    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.', v_tagihan_id;
    end if;

    if v_status_tagihan <> 'aktif' then
      raise exception 'Tagihan ID % tidak aktif.', v_tagihan_id;
    end if;

    if v_status_periode not in ('diterbitkan','ditutup') then
      raise exception 'Periode tagihan ID % belum diterbitkan.', v_tagihan_id;
    end if;

    if v_count = 0 then
      perform set_config('app.payment_batch_kk', v_kk_id::text, true);
    elsif current_setting('app.payment_batch_kk', true) is distinct from v_kk_id::text then
      raise exception 'Satu kwitansi hanya dapat memuat tagihan milik satu KK.';
    end if;

    select coalesce(sum(x.nominal_bayar),0)
      into v_terbayar
    from (
      select pi.nominal_bayar
      from public.pembayaran_iuran pi
      where pi.tagihan_iuran_id = v_tagihan_id
        and pi.status_pembayaran = 'tercatat'
      union all
      select d.nominal_bayar
      from public.pembayaran_iuran_batch_detail d
      join public.pembayaran_iuran_batch b on b.id = d.pembayaran_batch_id
      where d.tagihan_iuran_id = v_tagihan_id
        and b.status_pembayaran = 'tercatat'
    ) x;

    if v_terbayar + v_nominal > v_nominal_tagihan then
      raise exception 'Pembayaran untuk tagihan ID % melebihi sisa tagihan Rp %.',
        v_tagihan_id, (v_nominal_tagihan - v_terbayar);
    end if;

    if exists (
      select 1 from jsonb_array_elements(p_items) e
      where (e->>'tagihan_iuran_id')::bigint = v_tagihan_id
      group by (e->>'tagihan_iuran_id')::bigint
      having count(*) > 1
    ) then
      raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
    end if;

    v_total := v_total + v_nominal;
    v_count := v_count + 1;
  end loop;

  v_nomor_kwitansi := 'KWT-' ||
    to_char(now() at time zone 'Asia/Jakarta','YYYYMM') || '-' ||
    lpad(nextval('public.pembayaran_iuran_kwitansi_seq')::text,6,'0');

  insert into public.pembayaran_iuran_batch (
    total_nominal, metode_pembayaran, nomor_kwitansi, catatan, created_by
  ) values (
    v_total, p_metode_pembayaran, v_nomor_kwitansi, p_catatan, v_user
  ) returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.pembayaran_iuran_batch_detail (
      pembayaran_batch_id, tagihan_iuran_id, nominal_bayar
    ) values (
      v_batch_id,
      (v_item->>'tagihan_iuran_id')::bigint,
      (v_item->>'nominal_bayar')::numeric
    );
  end loop;

  return v_batch_id;
end;
$function$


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
  IF v_user IS NULL OR NOT private.is_staff() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  END IF;

  IF p_tanggal_bayar IS NULL OR p_tanggal_bayar < DATE '2026-12-01' THEN
    RAISE EXCEPTION 'Tanggal pembayaran uji minimal 1 Desember 2026; pembayaran operasional dimulai 1 Januari 2027.';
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

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;

       OR coalesce(e->>'nominal_bayar','') !~ '^[0-9]+(\.[0-9]{1,2})?

  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Maksimal 100 tagihan dalam satu pembayaran.';
  END IF;

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;

       or coalesce(e->>'nominal_bayar','') !~ '^[0-9]+(\.[0-9]{1,2})?

  if jsonb_array_length(p_items) > 100 then
    raise exception 'Maksimal 100 tagihan dalam satu pembayaran.';
  end if;

  -- Validate IDs and reject duplicates before taking any row locks.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    group by (e->>'tagihan_iuran_id')::bigint
    having count(*) > 1
  ) then
    raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  end if;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  for v_tagihan_id in
    select (e->>'tagihan_iuran_id')::bigint
    from jsonb_array_elements(p_items) e
    order by (e->>'tagihan_iuran_id')::bigint
  loop
    perform 1 from public.tagihan_iuran t
    where t.id=v_tagihan_id
    for update;
    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_tagihan_id := (v_item->>'tagihan_iuran_id')::bigint;
    v_nominal := (v_item->>'nominal_bayar')::numeric;

    if v_tagihan_id is null or v_nominal is null or v_nominal <= 0 then
      raise exception 'Rincian tagihan atau nominal pembayaran tidak valid.';
    end if;

    select t.nominal_tagihan, t.status_tagihan, p.status_periode, t.id_kk
      into v_nominal_tagihan, v_status_tagihan, v_status_periode, v_kk_id
    from public.tagihan_iuran t
    join public.periode_iuran p on p.id = t.periode_iuran_id
    where t.id = v_tagihan_id
    for update of t;

    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.', v_tagihan_id;
    end if;

    if v_status_tagihan <> 'aktif' then
      raise exception 'Tagihan ID % tidak aktif.', v_tagihan_id;
    end if;

    if v_status_periode not in ('diterbitkan','ditutup') then
      raise exception 'Periode tagihan ID % belum diterbitkan.', v_tagihan_id;
    end if;

    if v_count = 0 then
      perform set_config('app.payment_batch_kk', v_kk_id::text, true);
    elsif current_setting('app.payment_batch_kk', true) is distinct from v_kk_id::text then
      raise exception 'Satu kwitansi hanya dapat memuat tagihan milik satu KK.';
    end if;

    select coalesce(sum(x.nominal_bayar),0)
      into v_terbayar
    from (
      select pi.nominal_bayar
      from public.pembayaran_iuran pi
      where pi.tagihan_iuran_id = v_tagihan_id
        and pi.status_pembayaran = 'tercatat'
      union all
      select d.nominal_bayar
      from public.pembayaran_iuran_batch_detail d
      join public.pembayaran_iuran_batch b on b.id = d.pembayaran_batch_id
      where d.tagihan_iuran_id = v_tagihan_id
        and b.status_pembayaran = 'tercatat'
    ) x;

    if v_terbayar + v_nominal > v_nominal_tagihan then
      raise exception 'Pembayaran untuk tagihan ID % melebihi sisa tagihan Rp %.',
        v_tagihan_id, (v_nominal_tagihan - v_terbayar);
    end if;

    if exists (
      select 1 from jsonb_array_elements(p_items) e
      where (e->>'tagihan_iuran_id')::bigint = v_tagihan_id
      group by (e->>'tagihan_iuran_id')::bigint
      having count(*) > 1
    ) then
      raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
    end if;

    v_total := v_total + v_nominal;
    v_count := v_count + 1;
  end loop;

  v_nomor_kwitansi := 'KWT-' ||
    to_char(now() at time zone 'Asia/Jakarta','YYYYMM') || '-' ||
    lpad(nextval('public.pembayaran_iuran_kwitansi_seq')::text,6,'0');

  insert into public.pembayaran_iuran_batch (
    total_nominal, metode_pembayaran, nomor_kwitansi, catatan, created_by
  ) values (
    v_total, p_metode_pembayaran, v_nomor_kwitansi, p_catatan, v_user
  ) returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.pembayaran_iuran_batch_detail (
      pembayaran_batch_id, tagihan_iuran_id, nominal_bayar
    ) values (
      v_batch_id,
      (v_item->>'tagihan_iuran_id')::bigint,
      (v_item->>'nominal_bayar')::numeric
    );
  end loop;

  return v_batch_id;
end;
$function$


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
  IF v_user IS NULL OR NOT private.is_staff() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  END IF;

  IF p_tanggal_bayar IS NULL OR p_tanggal_bayar < DATE '2026-12-01' THEN
    RAISE EXCEPTION 'Tanggal pembayaran uji minimal 1 Desember 2026; pembayaran operasional dimulai 1 Januari 2027.';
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

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;

  ) then
    raise exception 'Setiap rincian wajib memiliki ID tagihan dan nominal angka yang valid.';
  end if;

  if jsonb_array_length(p_items) > 100 then
    raise exception 'Maksimal 100 tagihan dalam satu pembayaran.';
  end if;

  -- Validate IDs and reject duplicates before taking any row locks.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    group by (e->>'tagihan_iuran_id')::bigint
    having count(*) > 1
  ) then
    raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  end if;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  for v_tagihan_id in
    select (e->>'tagihan_iuran_id')::bigint
    from jsonb_array_elements(p_items) e
    order by (e->>'tagihan_iuran_id')::bigint
  loop
    perform 1 from public.tagihan_iuran t
    where t.id=v_tagihan_id
    for update;
    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_tagihan_id := (v_item->>'tagihan_iuran_id')::bigint;
    v_nominal := (v_item->>'nominal_bayar')::numeric;

    if v_tagihan_id is null or v_nominal is null or v_nominal <= 0 then
      raise exception 'Rincian tagihan atau nominal pembayaran tidak valid.';
    end if;

    select t.nominal_tagihan, t.status_tagihan, p.status_periode, t.id_kk
      into v_nominal_tagihan, v_status_tagihan, v_status_periode, v_kk_id
    from public.tagihan_iuran t
    join public.periode_iuran p on p.id = t.periode_iuran_id
    where t.id = v_tagihan_id
    for update of t;

    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.', v_tagihan_id;
    end if;

    if v_status_tagihan <> 'aktif' then
      raise exception 'Tagihan ID % tidak aktif.', v_tagihan_id;
    end if;

    if v_status_periode not in ('diterbitkan','ditutup') then
      raise exception 'Periode tagihan ID % belum diterbitkan.', v_tagihan_id;
    end if;

    if v_count = 0 then
      perform set_config('app.payment_batch_kk', v_kk_id::text, true);
    elsif current_setting('app.payment_batch_kk', true) is distinct from v_kk_id::text then
      raise exception 'Satu kwitansi hanya dapat memuat tagihan milik satu KK.';
    end if;

    select coalesce(sum(x.nominal_bayar),0)
      into v_terbayar
    from (
      select pi.nominal_bayar
      from public.pembayaran_iuran pi
      where pi.tagihan_iuran_id = v_tagihan_id
        and pi.status_pembayaran = 'tercatat'
      union all
      select d.nominal_bayar
      from public.pembayaran_iuran_batch_detail d
      join public.pembayaran_iuran_batch b on b.id = d.pembayaran_batch_id
      where d.tagihan_iuran_id = v_tagihan_id
        and b.status_pembayaran = 'tercatat'
    ) x;

    if v_terbayar + v_nominal > v_nominal_tagihan then
      raise exception 'Pembayaran untuk tagihan ID % melebihi sisa tagihan Rp %.',
        v_tagihan_id, (v_nominal_tagihan - v_terbayar);
    end if;

    if exists (
      select 1 from jsonb_array_elements(p_items) e
      where (e->>'tagihan_iuran_id')::bigint = v_tagihan_id
      group by (e->>'tagihan_iuran_id')::bigint
      having count(*) > 1
    ) then
      raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
    end if;

    v_total := v_total + v_nominal;
    v_count := v_count + 1;
  end loop;

  v_nomor_kwitansi := 'KWT-' ||
    to_char(now() at time zone 'Asia/Jakarta','YYYYMM') || '-' ||
    lpad(nextval('public.pembayaran_iuran_kwitansi_seq')::text,6,'0');

  insert into public.pembayaran_iuran_batch (
    total_nominal, metode_pembayaran, nomor_kwitansi, catatan, created_by
  ) values (
    v_total, p_metode_pembayaran, v_nomor_kwitansi, p_catatan, v_user
  ) returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.pembayaran_iuran_batch_detail (
      pembayaran_batch_id, tagihan_iuran_id, nominal_bayar
    ) values (
      v_batch_id,
      (v_item->>'tagihan_iuran_id')::bigint,
      (v_item->>'nominal_bayar')::numeric
    );
  end loop;

  return v_batch_id;
end;
$function$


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
  IF v_user IS NULL OR NOT private.is_staff() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  END IF;

  IF p_tanggal_bayar IS NULL OR p_tanggal_bayar < DATE '2026-12-01' THEN
    RAISE EXCEPTION 'Tanggal pembayaran uji minimal 1 Desember 2026; pembayaran operasional dimulai 1 Januari 2027.';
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

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;

  ) THEN
    RAISE EXCEPTION 'Setiap rincian wajib memiliki ID tagihan dan nominal angka yang valid.';
  END IF;

  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Maksimal 100 tagihan dalam satu pembayaran.';
  END IF;

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;

       or coalesce(e->>'nominal_bayar','') !~ '^[0-9]+(\.[0-9]{1,2})?

  if jsonb_array_length(p_items) > 100 then
    raise exception 'Maksimal 100 tagihan dalam satu pembayaran.';
  end if;

  -- Validate IDs and reject duplicates before taking any row locks.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    group by (e->>'tagihan_iuran_id')::bigint
    having count(*) > 1
  ) then
    raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  end if;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  for v_tagihan_id in
    select (e->>'tagihan_iuran_id')::bigint
    from jsonb_array_elements(p_items) e
    order by (e->>'tagihan_iuran_id')::bigint
  loop
    perform 1 from public.tagihan_iuran t
    where t.id=v_tagihan_id
    for update;
    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_tagihan_id := (v_item->>'tagihan_iuran_id')::bigint;
    v_nominal := (v_item->>'nominal_bayar')::numeric;

    if v_tagihan_id is null or v_nominal is null or v_nominal <= 0 then
      raise exception 'Rincian tagihan atau nominal pembayaran tidak valid.';
    end if;

    select t.nominal_tagihan, t.status_tagihan, p.status_periode, t.id_kk
      into v_nominal_tagihan, v_status_tagihan, v_status_periode, v_kk_id
    from public.tagihan_iuran t
    join public.periode_iuran p on p.id = t.periode_iuran_id
    where t.id = v_tagihan_id
    for update of t;

    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.', v_tagihan_id;
    end if;

    if v_status_tagihan <> 'aktif' then
      raise exception 'Tagihan ID % tidak aktif.', v_tagihan_id;
    end if;

    if v_status_periode not in ('diterbitkan','ditutup') then
      raise exception 'Periode tagihan ID % belum diterbitkan.', v_tagihan_id;
    end if;

    if v_count = 0 then
      perform set_config('app.payment_batch_kk', v_kk_id::text, true);
    elsif current_setting('app.payment_batch_kk', true) is distinct from v_kk_id::text then
      raise exception 'Satu kwitansi hanya dapat memuat tagihan milik satu KK.';
    end if;

    select coalesce(sum(x.nominal_bayar),0)
      into v_terbayar
    from (
      select pi.nominal_bayar
      from public.pembayaran_iuran pi
      where pi.tagihan_iuran_id = v_tagihan_id
        and pi.status_pembayaran = 'tercatat'
      union all
      select d.nominal_bayar
      from public.pembayaran_iuran_batch_detail d
      join public.pembayaran_iuran_batch b on b.id = d.pembayaran_batch_id
      where d.tagihan_iuran_id = v_tagihan_id
        and b.status_pembayaran = 'tercatat'
    ) x;

    if v_terbayar + v_nominal > v_nominal_tagihan then
      raise exception 'Pembayaran untuk tagihan ID % melebihi sisa tagihan Rp %.',
        v_tagihan_id, (v_nominal_tagihan - v_terbayar);
    end if;

    if exists (
      select 1 from jsonb_array_elements(p_items) e
      where (e->>'tagihan_iuran_id')::bigint = v_tagihan_id
      group by (e->>'tagihan_iuran_id')::bigint
      having count(*) > 1
    ) then
      raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
    end if;

    v_total := v_total + v_nominal;
    v_count := v_count + 1;
  end loop;

  v_nomor_kwitansi := 'KWT-' ||
    to_char(now() at time zone 'Asia/Jakarta','YYYYMM') || '-' ||
    lpad(nextval('public.pembayaran_iuran_kwitansi_seq')::text,6,'0');

  insert into public.pembayaran_iuran_batch (
    total_nominal, metode_pembayaran, nomor_kwitansi, catatan, created_by
  ) values (
    v_total, p_metode_pembayaran, v_nomor_kwitansi, p_catatan, v_user
  ) returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.pembayaran_iuran_batch_detail (
      pembayaran_batch_id, tagihan_iuran_id, nominal_bayar
    ) values (
      v_batch_id,
      (v_item->>'tagihan_iuran_id')::bigint,
      (v_item->>'nominal_bayar')::numeric
    );
  end loop;

  return v_batch_id;
end;
$function$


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
  IF v_user IS NULL OR NOT private.is_staff() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  END IF;

  IF p_tanggal_bayar IS NULL OR p_tanggal_bayar < DATE '2026-12-01' THEN
    RAISE EXCEPTION 'Tanggal pembayaran uji minimal 1 Desember 2026; pembayaran operasional dimulai 1 Januari 2027.';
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

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;

  ) then
    raise exception 'Setiap rincian wajib memiliki ID tagihan dan nominal angka yang valid.';
  end if;

  if jsonb_array_length(p_items) > 100 then
    raise exception 'Maksimal 100 tagihan dalam satu pembayaran.';
  end if;

  -- Validate IDs and reject duplicates before taking any row locks.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    group by (e->>'tagihan_iuran_id')::bigint
    having count(*) > 1
  ) then
    raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  end if;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  for v_tagihan_id in
    select (e->>'tagihan_iuran_id')::bigint
    from jsonb_array_elements(p_items) e
    order by (e->>'tagihan_iuran_id')::bigint
  loop
    perform 1 from public.tagihan_iuran t
    where t.id=v_tagihan_id
    for update;
    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_tagihan_id := (v_item->>'tagihan_iuran_id')::bigint;
    v_nominal := (v_item->>'nominal_bayar')::numeric;

    if v_tagihan_id is null or v_nominal is null or v_nominal <= 0 then
      raise exception 'Rincian tagihan atau nominal pembayaran tidak valid.';
    end if;

    select t.nominal_tagihan, t.status_tagihan, p.status_periode, t.id_kk
      into v_nominal_tagihan, v_status_tagihan, v_status_periode, v_kk_id
    from public.tagihan_iuran t
    join public.periode_iuran p on p.id = t.periode_iuran_id
    where t.id = v_tagihan_id
    for update of t;

    if not found then
      raise exception 'Tagihan dengan ID % tidak ditemukan.', v_tagihan_id;
    end if;

    if v_status_tagihan <> 'aktif' then
      raise exception 'Tagihan ID % tidak aktif.', v_tagihan_id;
    end if;

    if v_status_periode not in ('diterbitkan','ditutup') then
      raise exception 'Periode tagihan ID % belum diterbitkan.', v_tagihan_id;
    end if;

    if v_count = 0 then
      perform set_config('app.payment_batch_kk', v_kk_id::text, true);
    elsif current_setting('app.payment_batch_kk', true) is distinct from v_kk_id::text then
      raise exception 'Satu kwitansi hanya dapat memuat tagihan milik satu KK.';
    end if;

    select coalesce(sum(x.nominal_bayar),0)
      into v_terbayar
    from (
      select pi.nominal_bayar
      from public.pembayaran_iuran pi
      where pi.tagihan_iuran_id = v_tagihan_id
        and pi.status_pembayaran = 'tercatat'
      union all
      select d.nominal_bayar
      from public.pembayaran_iuran_batch_detail d
      join public.pembayaran_iuran_batch b on b.id = d.pembayaran_batch_id
      where d.tagihan_iuran_id = v_tagihan_id
        and b.status_pembayaran = 'tercatat'
    ) x;

    if v_terbayar + v_nominal > v_nominal_tagihan then
      raise exception 'Pembayaran untuk tagihan ID % melebihi sisa tagihan Rp %.',
        v_tagihan_id, (v_nominal_tagihan - v_terbayar);
    end if;

    if exists (
      select 1 from jsonb_array_elements(p_items) e
      where (e->>'tagihan_iuran_id')::bigint = v_tagihan_id
      group by (e->>'tagihan_iuran_id')::bigint
      having count(*) > 1
    ) then
      raise exception 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
    end if;

    v_total := v_total + v_nominal;
    v_count := v_count + 1;
  end loop;

  v_nomor_kwitansi := 'KWT-' ||
    to_char(now() at time zone 'Asia/Jakarta','YYYYMM') || '-' ||
    lpad(nextval('public.pembayaran_iuran_kwitansi_seq')::text,6,'0');

  insert into public.pembayaran_iuran_batch (
    total_nominal, metode_pembayaran, nomor_kwitansi, catatan, created_by
  ) values (
    v_total, p_metode_pembayaran, v_nomor_kwitansi, p_catatan, v_user
  ) returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.pembayaran_iuran_batch_detail (
      pembayaran_batch_id, tagihan_iuran_id, nominal_bayar
    ) values (
      v_batch_id,
      (v_item->>'tagihan_iuran_id')::bigint,
      (v_item->>'nominal_bayar')::numeric
    );
  end loop;

  return v_batch_id;
end;
$function$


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
  IF v_user IS NULL OR NOT private.is_staff() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya petugas/admin terdaftar yang dapat mencatat pembayaran.';
  END IF;

  IF p_tanggal_bayar IS NULL OR p_tanggal_bayar < DATE '2026-12-01' THEN
    RAISE EXCEPTION 'Tanggal pembayaran uji minimal 1 Desember 2026; pembayaran operasional dimulai 1 Januari 2027.';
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

  -- Validate IDs and reject duplicates before taking any row locks.
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) e
    GROUP BY (e->>'tagihan_iuran_id')::bigint
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Tagihan yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  -- Global lock order: tagihan ID ascending, regardless of JSON item order.
  FOR v_tagihan_id IN
    SELECT (e->>'tagihan_iuran_id')::bigint
    FROM jsonb_array_elements(p_items) e
    ORDER BY (e->>'tagihan_iuran_id')::bigint
  LOOP
    PERFORM 1 FROM public.tagihan_iuran t
    WHERE t.id=v_tagihan_id
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tagihan dengan ID % tidak ditemukan.',v_tagihan_id;
    END IF;
  END LOOP;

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

  RETURN v_batch_id;
END;
$function$

-- Preserve the existing public wrapper signatures and grants. The frontend
-- currently calls the four-argument overload; the three-argument overload
-- remains non-executable by authenticated unless existing ACL policy changes.
-- Validate ACLs and run concurrency tests in a disposable database before use.

commit;
