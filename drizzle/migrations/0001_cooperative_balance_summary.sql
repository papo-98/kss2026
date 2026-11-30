CREATE OR REPLACE FUNCTION public.cooperative_balance()
RETURNS TABLE(total_funds numeric, outstanding_loans numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR EXISTS (SELECT 1 FROM public.members WHERE user_id = auth.uid())
  ) THEN
    RAISE EXCEPTION 'Akun belum terhubung ke anggota' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT
    COALESCE((SELECT SUM(s.wajib + s.tabungan + s.deposit) FROM public.savings s), 0)
    + COALESCE((SELECT SUM(d.amount) FROM public.annual_deposits d), 0),
    COALESCE((SELECT SUM(GREATEST(0, l.amount - COALESCE(p.paid, 0)))
      FROM public.loans l
      LEFT JOIN (SELECT loan_id, SUM(pokok) AS paid FROM public.loan_payments GROUP BY loan_id) p
      ON p.loan_id = l.id), 0);
END;
$$;
REVOKE ALL ON FUNCTION public.cooperative_balance() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cooperative_balance() TO authenticated;
COMMENT ON FUNCTION public.cooperative_balance() IS 'Authenticated cooperative aggregate only; member detail RLS remains unchanged.';