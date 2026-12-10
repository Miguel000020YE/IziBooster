-- ============================================================
-- IziBooster - Migration 002 : Fonctions transactionnelles atomiques (Wallet, Commandes, Remboursements)
-- ============================================================

-- 1. Crédit atomique du portefeuille après confirmation webhook (+ commission parrainage 7%)
CREATE OR REPLACE FUNCTION public.credit_wallet_from_deposit(
  p_gateway_reference TEXT,
  p_commission_rate NUMERIC DEFAULT 0.07
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tx public.transactions%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_commission NUMERIC(12, 2);
BEGIN
  SELECT * INTO v_tx
  FROM public.transactions
  WHERE gateway_reference = p_gateway_reference
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'transaction_not_found');
  END IF;

  -- Idempotence : si déjà validée, ne pas re-créditer
  IF v_tx.status = 'completed' THEN
    RETURN jsonb_build_object('ok', true, 'idempotent', true, 'transaction_id', v_tx.id);
  END IF;

  IF v_tx.type <> 'deposit' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_transaction_type');
  END IF;

  UPDATE public.transactions
  SET status = 'completed'
  WHERE id = v_tx.id;

  IF v_tx.currency = 'USD' THEN
    UPDATE public.profiles
    SET balance_usd = balance_usd + v_tx.amount
    WHERE id = v_tx.user_id
    RETURNING * INTO v_profile;
  ELSE
    UPDATE public.profiles
    SET balance_xof = balance_xof + v_tx.amount
    WHERE id = v_tx.user_id
    RETURNING * INTO v_profile;
  END IF;

  -- Versement de la commission d'affiliation au parrain si applicable
  IF v_profile.referred_by IS NOT NULL AND p_commission_rate > 0 THEN
    v_commission := ROUND(v_tx.amount * p_commission_rate, 2);
    IF v_commission > 0 THEN
      IF v_tx.currency = 'USD' THEN
        UPDATE public.profiles
        SET balance_usd = balance_usd + v_commission
        WHERE id = v_profile.referred_by;
      ELSE
        UPDATE public.profiles
        SET balance_xof = balance_xof + v_commission
        WHERE id = v_profile.referred_by;
      END IF;

      INSERT INTO public.transactions (
        user_id, type, amount, currency, status, metadata
      ) VALUES (
        v_profile.referred_by,
        'referral_commission',
        v_commission,
        v_tx.currency,
        'completed',
        jsonb_build_object(
          'source_transaction_id', v_tx.id,
          'referred_user_id', v_tx.user_id,
          'rate', p_commission_rate
        )
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'transaction_id', v_tx.id,
    'credited_amount', v_tx.amount,
    'currency', v_tx.currency
  );
END;
$$;

-- 2. Débit atomique du Wallet et création de commande
CREATE OR REPLACE FUNCTION public.place_order_debit(
  p_user_id UUID,
  p_service_id UUID,
  p_target_url TEXT,
  p_quantity INT,
  p_amount NUMERIC,
  p_currency TEXT DEFAULT 'XOF'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance NUMERIC(12, 2);
  v_order_id UUID;
BEGIN
  IF p_quantity <= 0 OR p_amount <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_amount_or_quantity');
  END IF;

  IF p_currency = 'USD' THEN
    SELECT balance_usd INTO v_balance
    FROM public.profiles
    WHERE id = p_user_id
    FOR UPDATE;

    IF v_balance IS NULL OR v_balance < p_amount THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'insufficient_balance', 'balance', COALESCE(v_balance, 0));
    END IF;

    UPDATE public.profiles
    SET balance_usd = balance_usd - p_amount
    WHERE id = p_user_id;
  ELSE
    SELECT balance_xof INTO v_balance
    FROM public.profiles
    WHERE id = p_user_id
    FOR UPDATE;

    IF v_balance IS NULL OR v_balance < p_amount THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'insufficient_balance', 'balance', COALESCE(v_balance, 0));
    END IF;

    UPDATE public.profiles
    SET balance_xof = balance_xof - p_amount
    WHERE id = p_user_id;
  END IF;

  INSERT INTO public.orders (
    user_id, service_id, target_url, quantity, amount_charged, currency, status, remains
  ) VALUES (
    p_user_id, p_service_id, p_target_url, p_quantity, p_amount, p_currency, 'pending', p_quantity
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.transactions (
    user_id, type, amount, currency, status, metadata
  ) VALUES (
    p_user_id,
    'order_payment',
    p_amount,
    p_currency,
    'completed',
    jsonb_build_object('order_id', v_order_id, 'service_id', p_service_id, 'quantity', p_quantity)
  );

  RETURN jsonb_build_object('ok', true, 'order_id', v_order_id);
END;
$$;

-- 3. Mise à jour du statut + remboursement automatique si canceled ou partial
CREATE OR REPLACE FUNCTION public.sync_order_status_with_refund(
  p_order_id UUID,
  p_new_status TEXT,
  p_start_count INT,
  p_remains INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_refund NUMERIC(12, 2) := 0;
  v_already_refunded BOOLEAN;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'order_not_found');
  END IF;

  UPDATE public.orders
  SET
    status = p_new_status,
    start_count = COALESCE(p_start_count, start_count),
    remains = COALESCE(p_remains, remains)
  WHERE id = p_order_id;

  IF p_new_status IN ('canceled', 'partial') THEN
    SELECT EXISTS (
      SELECT 1 FROM public.transactions
      WHERE type = 'refund' AND metadata->>'order_id' = p_order_id::TEXT
    ) INTO v_already_refunded;

    IF NOT v_already_refunded THEN
      IF p_new_status = 'canceled' THEN
        v_refund := v_order.amount_charged;
      ELSIF p_new_status = 'partial' AND v_order.quantity > 0 AND p_remains > 0 THEN
        v_refund := ROUND(v_order.amount_charged * LEAST(p_remains, v_order.quantity)::NUMERIC / v_order.quantity::NUMERIC, 2);
      END IF;

      IF v_refund > 0 THEN
        IF v_order.currency = 'USD' THEN
          UPDATE public.profiles
          SET balance_usd = balance_usd + v_refund
          WHERE id = v_order.user_id;
        ELSE
          UPDATE public.profiles
          SET balance_xof = balance_xof + v_refund
          WHERE id = v_order.user_id;
        END IF;

        INSERT INTO public.transactions (
          user_id, type, amount, currency, status, metadata
        ) VALUES (
          v_order.user_id,
          'refund',
          v_refund,
          v_order.currency,
          'completed',
          jsonb_build_object('order_id', v_order.id, 'reason', p_new_status, 'remains', p_remains)
        );
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object('ok', true, 'order_id', p_order_id, 'refund_amount', v_refund);
END;
$$;
