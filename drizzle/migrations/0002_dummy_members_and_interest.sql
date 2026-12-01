ALTER TABLE public.members ADD COLUMN is_dummy boolean NOT NULL DEFAULT false;
UPDATE public.members SET is_dummy = true WHERE name = 'Pembagian Profit';

DROP FUNCTION IF EXISTS public.cooperative_balance();
CREATE FUNCTION public.cooperative_balance()
RETURNS TABLE(total_funds numeric, outstanding_loans numeric, total_interest numeric, member_count integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.members WHERE user_id = auth.uid())) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT
    (SELECT COALESCE(SUM(s.wajib + s.tabungan + s.deposit),0) FROM public.savings s)
      + (SELECT COALESCE(SUM(d.amount),0) FROM public.annual_deposits d),
    (SELECT COALESCE(SUM(GREATEST(0, l.amount - COALESCE((SELECT SUM(p.pokok) FROM public.loan_payments p WHERE p.loan_id = l.id),0))),0)
       FROM public.loans l JOIN public.members m ON m.id = l.member_id WHERE NOT m.is_dummy),
    (SELECT COALESCE(SUM(p.bunga),0) FROM public.loan_payments p JOIN public.members m ON m.id = p.member_id WHERE NOT m.is_dummy)
      + (SELECT COALESCE(SUM(h.bunga),0) FROM public.loan_history h JOIN public.members m ON m.id = h.member_id WHERE NOT m.is_dummy),
    (SELECT COUNT(*)::integer FROM public.members m WHERE NOT m.is_dummy);
END $$;
REVOKE EXECUTE ON FUNCTION public.cooperative_balance() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cooperative_balance() TO authenticated, service_role;