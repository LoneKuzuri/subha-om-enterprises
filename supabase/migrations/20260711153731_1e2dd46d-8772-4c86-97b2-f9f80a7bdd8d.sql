DROP FUNCTION IF EXISTS public.create_order(text,text,text,text,text,jsonb,numeric,numeric);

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
  v_grand NUMERIC;
  new_order_id UUID;
  new_order_no TEXT;
  uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF jsonb_array_length(_items) = 0 THEN RAISE EXCEPTION 'Empty cart'; END IF;

  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    SELECT * INTO p FROM public.products pr WHERE pr.id = (it->>'product_id')::UUID FOR UPDATE;
    IF NOT FOUND OR NOT p.active THEN RAISE EXCEPTION 'Product unavailable'; END IF;
    v_qty := (it->>'qty')::INT;
    IF v_qty < p.min_order_qty THEN RAISE EXCEPTION 'Below minimum order qty for %', p.name; END IF;
    IF v_qty > p.stock THEN RAISE EXCEPTION 'Insufficient stock for %', p.name; END IF;
    v_subtotal := v_subtotal + (p.wholesale_price * v_qty);
  END LOOP;

  v_vat := ROUND(v_subtotal * _vat_percent / 100, 2);
  v_grand := v_subtotal + v_vat - COALESCE(_discount,0);

  INSERT INTO public.orders (customer_id, name, phone, address, email, notes, subtotal, vat_amount, discount, grand_total)
  VALUES (uid, _name, _phone, _address, _email, _notes, v_subtotal, v_vat, COALESCE(_discount,0), v_grand)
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

GRANT EXECUTE ON FUNCTION public.create_order(text,text,text,text,text,jsonb,numeric,numeric) TO authenticated;

NOTIFY pgrst, 'reload schema';