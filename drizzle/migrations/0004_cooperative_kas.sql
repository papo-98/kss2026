CREATE OR REPLACE FUNCTION public.cooperative_kas()
RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.members WHERE user_id = auth.uid())) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN (SELECT COALESCE(SUM(s.wajib + s.tabungan + s.deposit),0) FROM public.savings s)
    + (SELECT COALESCE(SUM(d.amount),0) FROM public.annual_deposits d WHERE d.paid_date IS NOT NULL)
    + (SELECT COALESCE(SUM(p.pokok + p.bunga + p.denda),0) FROM public.loan_payments p WHERE p.pay_date IS NOT NULL)
    + (SELECT COALESCE(SUM(h.bunga + h.denda),0) FROM public.loan_history h)
    - (SELECT COALESCE(SUM(l.amount),0) FROM public.loans l WHERE l.loan_date IS NOT NULL);
END $$;
REVOKE EXECUTE ON FUNCTION public.cooperative_kas() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cooperative_kas() TO authenticated, service_role;