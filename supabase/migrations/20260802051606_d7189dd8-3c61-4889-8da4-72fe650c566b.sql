-- 1. Harden create_order: server-side VAT, admin-only discount, disabled-account block
CREATE OR REPLACE FUNCTION public.create_order(_name text, _phone text, _address text, _email text, _notes text, _items jsonb, _vat_percent numeric, _discount numeric)
 RETURNS TABLE(id uuid, order_no text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  it JSONB;
  p RECORD;
  v_qty INT;
  v_price NUMERIC;
  v_line NUMERIC;
  v_subtotal NUMERIC := 0;
  v_vat NUMERIC;
  v_vat_pct NUMERIC;
  v_discount NUMERIC := 0;
  v_grand NUMERIC;
  v_is_admin BOOLEAN;
  new_order_id UUID;
  new_order_no TEXT;
  uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  IF EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = uid AND pr.disabled) THEN
    RAISE EXCEPTION 'Account disabled';
  END IF;

  IF _items IS NULL OR jsonb_array_length(_items) = 0 THEN RAISE EXCEPTION 'Empty cart'; END IF;

  v_is_admin := public.has_role(uid, 'admin');

  -- VAT always comes from settings, never the client
  SELECT s.vat_percent INTO v_vat_pct FROM public.settings s WHERE s.id = 1;
  v_vat_pct := COALESCE(v_vat_pct, 13);

  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    SELECT * INTO p FROM public.products pr WHERE pr.id = (it->>'product_id')::UUID FOR UPDATE;
    IF NOT FOUND OR NOT p.active THEN RAISE EXCEPTION 'Product unavailable'; END IF;
    v_qty := (it->>'qty')::INT;
    IF v_qty IS NULL OR v_qty <= 0 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
    IF v_qty < p.min_order_qty THEN RAISE EXCEPTION 'Below minimum order qty for %', p.name; END IF;
    IF v_qty > p.stock THEN RAISE EXCEPTION 'Insufficient stock for %', p.name; END IF;
    v_subtotal := v_subtotal + (p.wholesale_price * v_qty);
  END LOOP;

  v_vat := ROUND(v_subtotal * v_vat_pct / 100, 2);

  -- Discounts are admin-only and clamped to the order value
  IF v_is_admin THEN
    v_discount := LEAST(GREATEST(COALESCE(_discount, 0), 0), v_subtotal + v_vat);
  ELSE
    v_discount := 0;
  END IF;

  v_grand := v_subtotal + v_vat - v_discount;

  INSERT INTO public.orders (customer_id, name, phone, address, email, notes, subtotal, vat_amount, discount, grand_total)
  VALUES (uid, _name, _phone, _address, _email, _notes, v_subtotal, v_vat, v_discount, v_grand)
  RETURNING orders.id, orders.order_no INTO new_order_id, new_order_no;

  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    SELECT * INTO p FROM public.products pr WHERE pr.id = (it->>'product_id')::UUID FOR UPDATE;
    v_qty := (it->>'qty')::INT;
    v_price := p.wholesale_price;
    v_line := v_price * v_qty;
    INSERT INTO public.order_items (order_id, product_id, name_snapshot, sku_snapshot, price, qty, line_total)
    VALUES (new_order_id, p.id, p.name, p.sku, v_price, v_qty, v_line);
    UPDATE public.products SET stock = stock - v_qty WHERE public.products.id = p.id;
    INSERT INTO public.inventory_movements (product_id, delta, reason, admin_id) VALUES (p.id, -v_qty, 'order:'||new_order_no, uid);
  END LOOP;

  RETURN QUERY SELECT new_order_id AS id, new_order_no AS order_no;
END; $function$;

-- 2. Block disabled accounts from inserting orders directly via the Data API
DROP POLICY IF EXISTS orders_owner_insert ON public.orders;
CREATE POLICY orders_owner_insert ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (
    customer_id = auth.uid()
    AND NOT EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = auth.uid() AND pr.disabled)
  );

DROP POLICY IF EXISTS order_items_owner_insert ON public.order_items;
CREATE POLICY order_items_owner_insert ON public.order_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND o.customer_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = auth.uid() AND pr.disabled)
  );

-- 3. Restrict EXECUTE on SECURITY DEFINER / internal functions
REVOKE ALL ON FUNCTION public.create_order(text, text, text, text, text, jsonb, numeric, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_order(text, text, text, text, text, jsonb, numeric, numeric) TO authenticated;

REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
