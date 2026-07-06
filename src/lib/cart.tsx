import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";

export type CartItem = {
  product_id: string;
  sku: string;
  name: string;
  price: number;
  qty: number;
  image_url: string | null;
  unit: string;
  min_order_qty: number;
  stock: number;
};

type State = { items: CartItem[] };
type Action =
  | { type: "add"; item: CartItem }
  | { type: "set_qty"; product_id: string; qty: number }
  | { type: "remove"; product_id: string }
  | { type: "clear" }
  | { type: "hydrate"; items: CartItem[] };

const KEY = "soe-cart-v1";

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return { items: action.items };
    case "add": {
      const existing = state.items.find((i) => i.product_id === action.item.product_id);
      const items = existing
        ? state.items.map((i) =>
            i.product_id === action.item.product_id
              ? { ...i, qty: Math.min(i.stock, i.qty + action.item.qty) }
              : i,
          )
        : [...state.items, action.item];
      return { items };
    }
    case "set_qty":
      return {
        items: state.items
          .map((i) => (i.product_id === action.product_id ? { ...i, qty: action.qty } : i))
          .filter((i) => i.qty > 0),
      };
    case "remove":
      return { items: state.items.filter((i) => i.product_id !== action.product_id) };
    case "clear":
      return { items: [] };
  }
}

type Ctx = {
  items: CartItem[];
  add: (item: CartItem) => void;
  setQty: (product_id: string, qty: number) => void;
  remove: (product_id: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
};

const CartCtx = createContext<Ctx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [] });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) dispatch({ type: "hydrate", items: JSON.parse(raw) });
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(KEY, JSON.stringify(state.items));
  }, [state.items]);

  const value = useMemo<Ctx>(() => {
    const count = state.items.reduce((a, i) => a + i.qty, 0);
    const subtotal = state.items.reduce((a, i) => a + i.qty * i.price, 0);
    return {
      items: state.items,
      count,
      subtotal,
      add: (item) => dispatch({ type: "add", item }),
      setQty: (product_id, qty) => dispatch({ type: "set_qty", product_id, qty }),
      remove: (product_id) => dispatch({ type: "remove", product_id }),
      clear: () => dispatch({ type: "clear" }),
    };
  }, [state.items]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
