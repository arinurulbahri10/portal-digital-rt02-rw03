-- Allow a single payment batch to include outstanding bills from multiple periods.
-- The batch RPC already enforces that every selected bill belongs to one KK,
-- validates bill/period status and balances, and creates cash entries by dues category.
-- Remove only the obsolete single-period constraint; retain all other safeguards.

DROP TRIGGER IF EXISTS trg_validasi_satu_periode_pembayaran_batch
  ON public.pembayaran_iuran_batch_detail;

DROP FUNCTION IF EXISTS private.validasi_satu_periode_pembayaran_batch();
