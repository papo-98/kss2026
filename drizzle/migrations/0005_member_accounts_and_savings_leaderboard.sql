ALTER TABLE public.members ADD COLUMN rekening text;
UPDATE public.members SET rekening = CASE lower(name) WHEN 'sujana' THEN 'BCA 6485011441' WHEN 'loly' THEN 'Cash/Tunai' WHEN 'harta' THEN 'BCA 6485011459' WHEN 'reny' THEN 'BCA 0490520520' WHEN 'mahardika' THEN 'BCA 7720603483' WHEN 'dessy' THEN 'MANDIRI 1750001816247' WHEN 'papo' THEN 'BCA 7670570911' END WHERE NOT is_dummy AND lower(name) IN ('sujana','loly','harta','reny','mahardika','dessy','papo');
CREATE FUNCTION public.cooperative_savings_leaderboard() RETURNS TABLE(name text, total_savings numeric, is_me boolean) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
IF NOT (public.has_role(auth.uid(), 'admin') OR EXISTS(SELECT 1 FROM public.members WHERE user_id=auth.uid())) THEN RAISE EXCEPTION 'not allowed' USING ERRCODE='42501'; END IF;
RETURN QUERY SELECT m.name, COALESCE(s.total,0), COALESCE(m.user_id=auth.uid(),false) FROM public.members m LEFT JOIN (SELECT member_id, SUM(wajib+tabungan+deposit) AS total FROM public.savings GROUP BY member_id) s ON s.member_id=m.id WHERE NOT m.is_dummy ORDER BY COALESCE(s.total,0) DESC, m.code;
END $$;
REVOKE ALL ON FUNCTION public.cooperative_savings_leaderboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cooperative_savings_leaderboard() TO authenticated;