-- Balikkan 000017: matikan Row Level Security di seluruh tabel public.
--
-- Dipakai hanya bila memang ada alasan untuk membuka PostgREST ke klien —
-- setelah kebijakan yang sesuai tabelnya ditulis, bukan sebagai jalan pintas
-- untuk menghapus peringatan Supabase.
DO $$
DECLARE
  t record;
BEGIN
  FOR t IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
