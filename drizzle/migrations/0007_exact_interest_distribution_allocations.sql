CREATE OR REPLACE FUNCTION public.interest_distribution_page(p_year integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
 v_is_admin boolean := public.has_role(auth.uid(), 'admin');
 v_dist public.interest_distributions%ROWTYPE;
 v_total numeric;
 v_count integer;
 v_share numeric;
BEGIN
 IF NOT (v_is_admin OR EXISTS (SELECT 1 FROM public.members m WHERE m.user_id = auth.uid())) THEN
  RAISE EXCEPTION 'Tidak diizinkan' USING ERRCODE = '42501';
 END IF;
 SELECT * INTO v_dist FROM public.interest_distributions d WHERE d.year = p_year;
 IF v_dist.distributed_at IS NOT NULL THEN
  v_total := v_dist.total_amount; v_count := v_dist.member_count; v_share := v_dist.share_amount;
 ELSE
  v_total := CASE WHEN p_year = 2026 THEN 953000 ELSE public.interest_year_total(p_year) END;
  SELECT COUNT(*)::integer INTO v_count FROM public.members m WHERE NOT m.is_dummy;
  v_share := CASE WHEN v_count > 0 THEN CEIL(v_total / v_count) ELSE 0 END;
 END IF;
 RETURN (
  SELECT jsonb_build_object('year',p_year,'totalInterest',v_total,'memberCount',v_count,'shareAmount',v_share,
   'distributionDate',COALESCE(v_dist.distribution_date,make_date(p_year,12,31)),
   'distributedAt',v_dist.distributed_at,'distributed',v_dist.distributed_at IS NOT NULL,
   'canManage',v_is_admin AND v_dist.distributed_at IS NULL,
   'recipients',COALESCE(jsonb_agg(jsonb_build_object(
    'memberId',CASE WHEN v_is_admin THEN m.id::text ELSE NULL END,
    'code',m.code,'name',CASE WHEN v_is_admin THEN m.name ELSE 'Anggota #' || LPAD(m.code::text,2,'0') END,
    'label','Anggota #' || LPAD(m.code::text,2,'0'),'initial',UPPER(LEFT(m.name,1)),
    'amount',CASE WHEN v_dist.distributed_at IS NOT NULL THEN r.amount
     WHEN v_count > 0 THEN FLOOR(v_total/v_count) + CASE WHEN m.position <= MOD(v_total,v_count) THEN 1 ELSE 0 END ELSE 0 END,
    'received',CASE WHEN v_dist.distributed_at IS NOT NULL THEN true ELSE r.received_at IS NOT NULL END,
    'isMe',COALESCE(m.user_id=auth.uid(),false)) ORDER BY m.code,m.id),'[]'::jsonb))
  FROM (SELECT x.*,ROW_NUMBER() OVER (ORDER BY x.code,x.id) AS position FROM public.members x
   WHERE CASE WHEN v_dist.distributed_at IS NOT NULL THEN EXISTS(SELECT 1 FROM public.interest_distribution_recipients rr WHERE rr.member_id=x.id AND rr.distribution_id=v_dist.id) ELSE NOT x.is_dummy END) m
  LEFT JOIN public.interest_distribution_recipients r ON r.member_id=m.id AND r.distribution_id=v_dist.id
 );
END $$;
REVOKE EXECUTE ON FUNCTION public.interest_distribution_page(integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.interest_distribution_page(integer) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.ensure_interest_distribution(p_year integer)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
 v_id uuid; v_total numeric; v_count integer; v_share numeric; v_distributed_at timestamptz;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN
  RAISE EXCEPTION 'Hanya admin yang dapat mengubah pembagian bunga' USING ERRCODE='42501';
 END IF;
 PERFORM pg_advisory_xact_lock(817263+p_year);
 v_total := CASE WHEN p_year=2026 THEN 953000 ELSE public.interest_year_total(p_year) END;
 SELECT COUNT(*)::integer INTO v_count FROM public.members m WHERE NOT m.is_dummy;
 IF p_year=2026 AND v_count <> 7 THEN RAISE EXCEPTION 'Pembagian 2026 harus memiliki tujuh anggota asli'; END IF;
 v_share := CASE WHEN v_count>0 THEN CEIL(v_total/v_count) ELSE 0 END;
 INSERT INTO public.interest_distributions(year,total_amount,member_count,share_amount,distribution_date,created_by)
 VALUES(p_year,v_total,v_count,v_share,make_date(p_year,12,31),auth.uid()) ON CONFLICT(year) DO NOTHING;
 SELECT d.id,d.distributed_at INTO v_id,v_distributed_at FROM public.interest_distributions d WHERE d.year=p_year FOR UPDATE;
 IF v_distributed_at IS NULL THEN
  UPDATE public.interest_distributions d SET total_amount=v_total,member_count=v_count,share_amount=v_share,distribution_date=make_date(p_year,12,31) WHERE d.id=v_id;
  DELETE FROM public.interest_distribution_recipients r WHERE r.distribution_id=v_id AND NOT EXISTS(SELECT 1 FROM public.members m WHERE m.id=r.member_id AND NOT m.is_dummy);
  INSERT INTO public.interest_distribution_recipients(distribution_id,member_id,amount)
  SELECT v_id,m.id,0 FROM public.members m WHERE NOT m.is_dummy ON CONFLICT(distribution_id,member_id) DO NOTHING;
  UPDATE public.interest_distribution_recipients r SET amount=FLOOR(v_total/v_count)+CASE WHEN m.position<=MOD(v_total,v_count) THEN 1 ELSE 0 END
  FROM (SELECT x.id,ROW_NUMBER() OVER(ORDER BY x.code,x.id) AS position FROM public.members x WHERE NOT x.is_dummy) m
  WHERE r.distribution_id=v_id AND r.member_id=m.id;
 END IF;
 RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.ensure_interest_distribution(integer) FROM public,anon;