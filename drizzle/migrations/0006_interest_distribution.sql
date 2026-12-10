CREATE TABLE public.interest_distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL UNIQUE,
  total_amount numeric NOT NULL DEFAULT 0,
  member_count integer NOT NULL DEFAULT 0,
  share_amount numeric NOT NULL DEFAULT 0,
  distribution_date date NOT NULL,
  distributed_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.interest_distributions TO authenticated;
GRANT ALL ON public.interest_distributions TO service_role;
ALTER TABLE public.interest_distributions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can read interest distributions"
ON public.interest_distributions FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin') OR EXISTS (SELECT 1 FROM public.members m WHERE m.user_id = (select auth.uid())));
CREATE POLICY "Admins can insert interest distributions"
ON public.interest_distributions FOR INSERT TO authenticated
WITH CHECK (public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins can update interest distributions"
ON public.interest_distributions FOR UPDATE TO authenticated
USING (public.has_role((select auth.uid()), 'admin'))
WITH CHECK (public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins can delete interest distributions"
ON public.interest_distributions FOR DELETE TO authenticated
USING (public.has_role((select auth.uid()), 'admin'));

CREATE TABLE public.interest_distribution_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  distribution_id uuid NOT NULL REFERENCES public.interest_distributions(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE RESTRICT,
  amount numeric NOT NULL DEFAULT 0,
  received_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (distribution_id, member_id)
);
CREATE INDEX interest_distribution_recipients_member_idx ON public.interest_distribution_recipients (member_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.interest_distribution_recipients TO authenticated;
GRANT ALL ON public.interest_distribution_recipients TO service_role;
ALTER TABLE public.interest_distribution_recipients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can read their own interest receipts"
ON public.interest_distribution_recipients FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin') OR member_id IN (SELECT public.my_member_ids()));
CREATE POLICY "Admins can insert interest receipts"
ON public.interest_distribution_recipients FOR INSERT TO authenticated
WITH CHECK (public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins can update interest receipts"
ON public.interest_distribution_recipients FOR UPDATE TO authenticated
USING (public.has_role((select auth.uid()), 'admin'))
WITH CHECK (public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins can delete interest receipts"
ON public.interest_distribution_recipients FOR DELETE TO authenticated
USING (public.has_role((select auth.uid()), 'admin'));

CREATE FUNCTION public.interest_year_total(p_year integer)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT COALESCE((SELECT SUM(p.bunga) FROM public.loan_payments p JOIN public.members m ON m.id = p.member_id WHERE NOT m.is_dummy AND p.pay_date IS NOT NULL AND EXTRACT(YEAR FROM p.pay_date) = p_year), 0)
    + COALESCE((SELECT SUM(h.bunga) FROM public.loan_history h JOIN public.members m ON m.id = h.member_id WHERE NOT m.is_dummy AND EXTRACT(YEAR FROM h.date) = p_year), 0);
$$;
REVOKE ALL ON FUNCTION public.interest_year_total(integer) FROM public, anon;

CREATE FUNCTION public.interest_distribution_page(p_year integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_is_admin boolean := public.has_role(auth.uid(), 'admin');
  v_dist public.interest_distributions%ROWTYPE;
  v_total numeric;
  v_count integer;
  v_share numeric;
BEGIN
  IF NOT (v_is_admin OR EXISTS (SELECT 1 FROM public.members m WHERE m.user_id = auth.uid())) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_dist FROM public.interest_distributions d WHERE d.year = p_year;
  IF v_dist.distributed_at IS NOT NULL THEN
    v_total := v_dist.total_amount;
    v_count := v_dist.member_count;
    v_share := v_dist.share_amount;
  ELSE
    v_total := public.interest_year_total(p_year);
    SELECT COUNT(*)::integer INTO v_count FROM public.members m WHERE NOT m.is_dummy;
    v_share := CASE WHEN v_count > 0 THEN v_total / v_count ELSE 0 END;
  END IF;
  RETURN (
    SELECT jsonb_build_object(
      'year', p_year,
      'totalInterest', v_total,
      'memberCount', v_count,
      'shareAmount', v_share,
      'distributionDate', COALESCE(v_dist.distribution_date, make_date(p_year, 12, 31)),
      'distributedAt', v_dist.distributed_at,
      'distributed', v_dist.distributed_at IS NOT NULL,
      'canManage', v_is_admin AND v_dist.distributed_at IS NULL,
      'recipients', COALESCE(jsonb_agg(jsonb_build_object(
        'memberId', CASE WHEN v_is_admin THEN m.id::text ELSE NULL END,
        'code', m.code,
        'name', CASE WHEN v_is_admin THEN m.name ELSE 'Anggota #' || LPAD(m.code::text, 2, '0') END,
        'label', 'Anggota #' || LPAD(m.code::text, 2, '0'),
        'initial', UPPER(LEFT(m.name, 1)),
        'amount', CASE WHEN v_dist.distributed_at IS NOT NULL THEN r.amount ELSE v_share END,
        'received', CASE WHEN v_dist.distributed_at IS NOT NULL THEN true ELSE r.received_at IS NOT NULL END,
        'isMe', m.user_id = auth.uid()
      ) ORDER BY m.code), '[]'::jsonb)
    )
    FROM public.members m
    LEFT JOIN public.interest_distribution_recipients r ON r.member_id = m.id AND r.distribution_id = v_dist.id
    WHERE CASE WHEN v_dist.distributed_at IS NOT NULL THEN r.id IS NOT NULL ELSE NOT m.is_dummy END
  );
END $$;
REVOKE EXECUTE ON FUNCTION public.interest_distribution_page(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.interest_distribution_page(integer) TO authenticated, service_role;

CREATE FUNCTION public.ensure_interest_distribution(p_year integer)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_id uuid;
  v_total numeric;
  v_count integer;
  v_share numeric;
  v_distributed_at timestamptz;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Hanya admin yang dapat mengubah pembagian bunga' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock(817263 + p_year);
  v_total := public.interest_year_total(p_year);
  SELECT COUNT(*)::integer INTO v_count FROM public.members m WHERE NOT m.is_dummy;
  v_share := CASE WHEN v_count > 0 THEN v_total / v_count ELSE 0 END;
  INSERT INTO public.interest_distributions (year, total_amount, member_count, share_amount, distribution_date, created_by)
  VALUES (p_year, v_total, v_count, v_share, make_date(p_year, 12, 31), auth.uid())
  ON CONFLICT (year) DO NOTHING;
  SELECT d.id, d.distributed_at INTO v_id, v_distributed_at FROM public.interest_distributions d WHERE d.year = p_year FOR UPDATE;
  IF v_distributed_at IS NULL THEN
    UPDATE public.interest_distributions d SET total_amount = v_total, member_count = v_count, share_amount = v_share WHERE d.id = v_id;
    DELETE FROM public.interest_distribution_recipients r WHERE r.distribution_id = v_id AND NOT EXISTS (SELECT 1 FROM public.members m WHERE m.id = r.member_id AND NOT m.is_dummy);
    INSERT INTO public.interest_distribution_recipients (distribution_id, member_id, amount)
    SELECT v_id, m.id, v_share FROM public.members m WHERE NOT m.is_dummy
    ON CONFLICT (distribution_id, member_id) DO NOTHING;
    UPDATE public.interest_distribution_recipients r SET amount = v_share WHERE r.distribution_id = v_id;
  END IF;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.ensure_interest_distribution(integer) FROM public, anon;

CREATE FUNCTION public.set_interest_recipient_received(p_year integer, p_member_id uuid, p_received boolean)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_id uuid;
  v_distributed_at timestamptz;
BEGIN
  v_id := public.ensure_interest_distribution(p_year);
  SELECT d.distributed_at INTO v_distributed_at FROM public.interest_distributions d WHERE d.id = v_id;
  IF v_distributed_at IS NOT NULL THEN
    RAISE EXCEPTION 'Pembagian tahun ini sudah selesai';
  END IF;
  INSERT INTO public.interest_distribution_recipients (distribution_id, member_id, received_at)
  SELECT v_id, m.id, CASE WHEN p_received THEN now() ELSE NULL END FROM public.members m WHERE m.id = p_member_id AND NOT m.is_dummy
  ON CONFLICT (distribution_id, member_id) DO UPDATE SET received_at = EXCLUDED.received_at;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Anggota penerima tidak ditemukan';
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.set_interest_recipient_received(integer, uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_interest_recipient_received(integer, uuid, boolean) TO authenticated, service_role;

CREATE FUNCTION public.distribute_interest(p_year integer)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_id uuid;
  v_distributed_at timestamptz;
BEGIN
  v_id := public.ensure_interest_distribution(p_year);
  SELECT d.distributed_at INTO v_distributed_at FROM public.interest_distributions d WHERE d.id = v_id FOR UPDATE;
  IF v_distributed_at IS NOT NULL THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.interest_distributions d WHERE d.id = v_id AND d.total_amount > 0 AND d.member_count > 0) THEN
    RAISE EXCEPTION 'Belum ada bunga atau anggota yang dapat dibagikan';
  END IF;
  UPDATE public.savings s
  SET deposit = s.deposit + r.amount
  FROM public.interest_distribution_recipients r
  WHERE r.distribution_id = v_id AND r.member_id = s.member_id AND s.year = p_year AND s.month = 12;
  INSERT INTO public.savings (member_id, year, month, paid_date, wajib, tabungan, deposit, method, note)
  SELECT r.member_id, p_year, 12, make_date(p_year, 12, 31), 0, 0, r.amount, 'Pembagian Bunga', 'Pembagian hasil bunga ' || p_year
  FROM public.interest_distribution_recipients r
  WHERE r.distribution_id = v_id
    AND NOT EXISTS (SELECT 1 FROM public.savings s WHERE s.member_id = r.member_id AND s.year = p_year AND s.month = 12);
  UPDATE public.interest_distribution_recipients r SET received_at = COALESCE(r.received_at, now()) WHERE r.distribution_id = v_id;
  UPDATE public.interest_distributions d SET distributed_at = now() WHERE d.id = v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.distribute_interest(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.distribute_interest(integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cooperative_kas()
RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.members WHERE user_id = auth.uid())) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN (SELECT COALESCE(SUM(s.wajib + s.tabungan + s.deposit),0) FROM public.savings s)
    + (SELECT COALESCE(SUM(d.amount),0) FROM public.annual_deposits d WHERE d.paid_date IS NOT NULL)
    + (SELECT COALESCE(SUM(p.pokok + p.bunga + p.denda),0) FROM public.loan_payments p WHERE p.pay_date IS NOT NULL)
    + (SELECT COALESCE(SUM(h.bunga + h.denda),0) FROM public.loan_history h)
    - (SELECT COALESCE(SUM(l.amount),0) FROM public.loans l WHERE l.loan_date IS NOT NULL)
    - (SELECT COALESCE(SUM(d.total_amount),0) FROM public.interest_distributions d WHERE d.distributed_at IS NOT NULL)
    - (SELECT COALESCE(SUM(d.total_amount),0) FROM public.interest_distributions d WHERE d.distributed_at IS NOT NULL);
END $$;
REVOKE EXECUTE ON FUNCTION public.cooperative_kas() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cooperative_kas() TO authenticated, service_role;