-- Enforce a single cancellation-reason policy for legacy and batch payments.
-- More than 5 characters means at least 6 after trimming whitespace.

CREATE OR REPLACE FUNCTION public.batalkan_pembayaran_iuran(
  p_pembayaran_id bigint,
  p_alasan text
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user uuid;
  v_status text;
  v_reason text;
  v_receipt text;
  v_amount numeric(14,2);
BEGIN
  v_user := auth.uid();
  v_reason := nullif(btrim(p_alasan), '');

  IF v_user IS NULL OR NOT private.is_admin() THEN
    RAISE EXCEPTION 'Hanya Super Admin yang boleh membatalkan pembayaran iuran.';
  END IF;
  IF v_reason IS NULL OR length(v_reason) < 6 THEN
    RAISE EXCEPTION 'Alasan pembatalan wajib lebih dari 5 karakter (minimal 6 karakter).';
  END IF;
  IF length(v_reason) > 500 THEN
    RAISE EXCEPTION 'Alasan pembatalan maksimal 500 karakter.';
  END IF;

  SELECT status_pembayaran, nomor_bukti, nominal_bayar
    INTO v_status, v_receipt, v_amount
  FROM public.pembayaran_iuran
  WHERE id = p_pembayaran_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data pembayaran tidak ditemukan.';
  END IF;
  IF v_status <> 'tercatat' THEN
    RAISE EXCEPTION 'Pembayaran bukan berstatus tercatat.';
  END IF;

  UPDATE public.pembayaran_iuran
  SET status_pembayaran = 'dibatalkan'
  WHERE id = p_pembayaran_id;

  INSERT INTO public.audit_logs(user_id, aktivitas, nama_tabel, data_id, keterangan)
  VALUES (
    v_user,
    'Pembatalan pembayaran iuran',
    'pembayaran_iuran',
    p_pembayaran_id::text,
    'Kwitansi ' || coalesce(v_receipt, '—') || ' · Nominal Rp ' ||
      coalesce(v_amount, 0)::text || ' · Alasan: ' || v_reason
  );

  RETURN true;
END;
$function$;

-- Restrict the new SECURITY DEFINER overload to authenticated callers.
REVOKE ALL ON FUNCTION public.batalkan_pembayaran_iuran(bigint, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.batalkan_pembayaran_iuran(bigint, text) TO authenticated;

-- Keep the old public signature fail-closed so older clients cannot bypass
-- the required reason/audit path.
CREATE OR REPLACE FUNCTION public.batalkan_pembayaran_iuran(p_pembayaran_id bigint)
RETURNS boolean
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  RAISE EXCEPTION 'Alasan pembatalan wajib disertakan.';
END;
$function$;

-- Enforce the same minimum on batch cancellation before delegating to the
-- existing audited implementation.
CREATE OR REPLACE FUNCTION public.batalkan_pembayaran_iuran_batch(
  p_batch_id bigint,
  p_alasan text
) RETURNS boolean
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
DECLARE
  v_reason text;
BEGIN
  v_reason := nullif(btrim(p_alasan), '');
  IF v_reason IS NULL OR length(v_reason) < 6 THEN
    RAISE EXCEPTION 'Alasan pembatalan wajib lebih dari 5 karakter (minimal 6 karakter).';
  END IF;
  IF length(v_reason) > 500 THEN
    RAISE EXCEPTION 'Alasan pembatalan maksimal 500 karakter.';
  END IF;
  RETURN private.batalkan_pembayaran_iuran_batch(p_batch_id, v_reason);
END;
$function$;

-- Restrict the audited batch-cancellation RPC to authenticated callers.
REVOKE ALL ON FUNCTION public.batalkan_pembayaran_iuran_batch(bigint, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.batalkan_pembayaran_iuran_batch(bigint, text) TO authenticated;

-- Disable the older no-reason batch endpoint as well.
CREATE OR REPLACE FUNCTION public.batalkan_pembayaran_iuran_batch(p_batch_id bigint)
RETURNS boolean
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  RAISE EXCEPTION 'Alasan pembatalan wajib disertakan.';
END;
$function$;


-- Database-level invariant: every payment batch may contain bills from only
-- one billing period. The deferred trigger validates the completed batch at
-- transaction commit, after all detail rows have been inserted.
CREATE OR REPLACE FUNCTION private.validasi_satu_periode_pembayaran_batch()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
DECLARE
  v_period_count integer;
BEGIN
  SELECT count(DISTINCT t.periode_iuran_id)
    INTO v_period_count
  FROM public.pembayaran_iuran_batch_detail d
  JOIN public.tagihan_iuran t ON t.id = d.tagihan_iuran_id
  WHERE d.pembayaran_batch_id = NEW.pembayaran_batch_id;

  IF v_period_count > 1 THEN
    RAISE EXCEPTION 'Satu pembayaran gabungan hanya boleh memuat tagihan dari satu periode iuran.';
  END IF;

  RETURN NEW;
END;
$function$;

-- This function is invoked only by its database trigger, not as an RPC.
REVOKE ALL ON FUNCTION private.validasi_satu_periode_pembayaran_batch() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_validasi_satu_periode_pembayaran_batch
  ON public.pembayaran_iuran_batch_detail;

CREATE CONSTRAINT TRIGGER trg_validasi_satu_periode_pembayaran_batch
AFTER INSERT OR UPDATE ON public.pembayaran_iuran_batch_detail
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION private.validasi_satu_periode_pembayaran_batch();


-- Close legacy direct-call paths that could bypass the audited public RPC.
-- The single-payment private function has no supported caller after the
-- reason-required public overload is installed.
REVOKE ALL ON FUNCTION private.batalkan_pembayaran_iuran(bigint)
  FROM PUBLIC, anon, authenticated;

-- Keep the no-reason private batch overload unavailable to API roles.
REVOKE ALL ON FUNCTION private.batalkan_pembayaran_iuran_batch(bigint)
  FROM PUBLIC, anon, authenticated;

-- Harden the audited private batch implementation itself as well as its
-- public wrapper, so direct authenticated calls cannot use the old 5-char
-- minimum. The authenticated role remains able to invoke this function
-- through the public wrapper; it still performs its own Super Admin check.
CREATE OR REPLACE FUNCTION private.batalkan_pembayaran_iuran_batch(
  p_batch_id bigint,
  p_alasan text
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_status text;
  v_nomor_kwitansi text;
  v_total numeric(14,2);
  v_user uuid;
  v_alasan text;
BEGIN
  v_user := auth.uid();
  v_alasan := nullif(btrim(p_alasan), '');

  IF v_user IS NULL OR NOT private.is_admin() THEN
    RAISE EXCEPTION 'Hanya Super Admin yang boleh membatalkan pembayaran iuran.';
  END IF;
  IF v_alasan IS NULL OR length(v_alasan) < 6 THEN
    RAISE EXCEPTION 'Alasan pembatalan wajib lebih dari 5 karakter (minimal 6 karakter).';
  END IF;
  IF length(v_alasan) > 500 THEN
    RAISE EXCEPTION 'Alasan pembatalan maksimal 500 karakter.';
  END IF;

  SELECT status_pembayaran, nomor_kwitansi, total_nominal
    INTO v_status, v_nomor_kwitansi, v_total
  FROM public.pembayaran_iuran_batch
  WHERE id = p_batch_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data pembayaran gabungan tidak ditemukan.';
  END IF;
  IF v_status <> 'tercatat' THEN
    RAISE EXCEPTION 'Pembayaran gabungan bukan berstatus tercatat.';
  END IF;

  UPDATE public.pembayaran_iuran_batch
  SET status_pembayaran = 'dibatalkan'
  WHERE id = p_batch_id;

  INSERT INTO public.audit_logs(user_id, aktivitas, nama_tabel, data_id, keterangan)
  VALUES (
    v_user,
    'Pembatalan pembayaran iuran',
    'pembayaran_iuran_batch',
    p_batch_id::text,
    'Kwitansi ' || v_nomor_kwitansi || ' · Total Rp ' || v_total::text || ' · Alasan: ' || v_alasan
  );

  RETURN true;
END;
$function$;

-- The legacy one-argument public endpoint is deliberately fail-closed;
-- revoke its authenticated grant so it is not presented as a usable RPC.
REVOKE ALL ON FUNCTION public.batalkan_pembayaran_iuran(bigint)
  FROM PUBLIC, anon, authenticated;
