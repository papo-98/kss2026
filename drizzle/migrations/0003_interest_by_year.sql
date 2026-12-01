CREATE FUNCTION public.cooperative_interest_by_year()
RETURNS TABLE(year integer, total_interest numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.members WHERE user_id = auth.uid())) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT x.y, SUM(x.b) FROM (
    SELECT EXTRACT(YEAR FROM p.pay_date)::integer AS y, p.bunga AS b FROM public.loan_payments p JOIN public.members m ON m.id = p.member_id WHERE NOT m.is_dummy AND p.pay_date IS NOT NULL
    UNION ALL
    SELECT EXTRACT(YEAR FROM h.date)::integer, h.bunga FROM public.loan_history h JOIN public.members m ON m.id = h.member_id WHERE NOT m.is_dummy
  ) x GROUP BY x.y ORDER BY x.y;
END $$;
REVOKE EXECUTE ON FUNCTION public.cooperative_interest_by_year() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cooperative_interest_by_year() TO authenticated, service_role;