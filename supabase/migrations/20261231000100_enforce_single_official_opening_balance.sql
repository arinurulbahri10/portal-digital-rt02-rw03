-- Enforce one official opening-balance transaction for the lifetime of the RT cash ledger.
-- December 2026 remains test-only and must not consume the official one-time slot.
-- This migration is source-controlled only; do not apply to production without approval.

CREATE TABLE IF NOT EXISTS private.saldo_awal_guard (
  singleton_key boolean PRIMARY KEY DEFAULT true CHECK (singleton_key IS TRUE),
  consumed_at timestamptz NOT NULL DEFAULT now(),
  transaction_id bigint
);

ALTER TABLE private.saldo_awal_guard ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.saldo_awal_guard FROM PUBLIC, anon, authenticated;

-- Preserve an already-existing official opening balance if this migration is
-- introduced after production has begun recording 2027+ opening balances.
INSERT INTO private.saldo_awal_guard (singleton_key, consumed_at, transaction_id)
SELECT
  true,
  min(created_at),
  (array_agg(id ORDER BY created_at, id))[1]
FROM public.transaksi_kas
WHERE jenis_transaksi = 'saldo_awal'
  AND tanggal_transaksi >= date '2027-01-01'
HAVING count(*) > 0
ON CONFLICT (singleton_key) DO NOTHING;

CREATE OR REPLACE FUNCTION private.guard_saldo_awal_once()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Once a row has been designated as opening balance, its type cannot be
  -- changed to evade the one-time guard. Cancellation/deletion also never
  -- releases the permanent marker.
  IF TG_OP = 'UPDATE' AND OLD.jenis_transaksi = 'saldo_awal' THEN
    IF NEW.jenis_transaksi <> 'saldo_awal' THEN
      RAISE EXCEPTION 'Jenis transaksi Saldo Awal tidak dapat diubah.';
    END IF;
    IF NEW.tanggal_transaksi < date '2027-01-01' THEN
      RAISE EXCEPTION 'Saldo Awal resmi hanya berlaku mulai Januari 2027.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.jenis_transaksi <> 'saldo_awal' THEN
    RETURN NEW;
  END IF;

  IF NEW.tanggal_transaksi < date '2027-01-01' THEN
    RAISE EXCEPTION 'Saldo Awal resmi hanya berlaku mulai Januari 2027.';
  END IF;

  IF auth.uid() IS NULL OR NOT private.is_admin() THEN
    RAISE EXCEPTION 'Hanya Super Admin yang boleh mencatat Saldo Awal.';
  END IF;

  INSERT INTO private.saldo_awal_guard (singleton_key, consumed_at, transaction_id)
  VALUES (true, now(), NEW.id)
  ON CONFLICT (singleton_key) DO NOTHING;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Saldo Awal resmi sudah pernah dicatat. Pencatatan hanya boleh satu kali.';
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.guard_saldo_awal_once() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_saldo_awal_once ON public.transaksi_kas;
CREATE TRIGGER trg_guard_saldo_awal_once
BEFORE INSERT OR UPDATE OF jenis_transaksi, tanggal_transaksi
ON public.transaksi_kas
FOR EACH ROW
EXECUTE FUNCTION private.guard_saldo_awal_once();

CREATE OR REPLACE FUNCTION public.saldo_awal_sudah_dicatat()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_admin() THEN
    RAISE EXCEPTION 'Hanya Super Admin yang boleh memeriksa status Saldo Awal.';
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM private.saldo_awal_guard
    WHERE singleton_key IS TRUE
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.saldo_awal_sudah_dicatat() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.saldo_awal_sudah_dicatat() TO authenticated;
