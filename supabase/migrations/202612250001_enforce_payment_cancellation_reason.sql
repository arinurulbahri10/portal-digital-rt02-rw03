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
