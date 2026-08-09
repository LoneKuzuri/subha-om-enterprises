import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicLayout } from "@/components/public-layout";
import { useCart } from "@/lib/cart";
import { nprLabel } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart — Subha Om Enterprises" },
      {
        name: "description",
        content:
          "Review your wholesale kirana order, adjust quantities and see VAT and totals before checking out with Subha Om Enterprises.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});


function CartPage() {
  const { items, setQty, remove, subtotal, clear } = useCart();
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => (await supabase.from("settings").select("*").eq("id", 1).maybeSingle()).data,
  });
  const vatPct = Number(settings?.vat_percent ?? 13);
  const vat = Math.round(subtotal * vatPct) / 100;
  const total = subtotal + vat;

  if (items.length === 0) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16 text-center">
          <ShoppingBag className="mx-auto size-12 text-muted-foreground" />
          <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
          <p className="text-muted-foreground mt-1">Browse the wholesale catalog to add products.</p>
          <Link to="/products" className="inline-block mt-6">
            <Button>Continue shopping</Button>
          </Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <h1 className="text-3xl font-bold mb-6">Your cart</h1>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {items.map((i) => (
              <div key={i.product_id} className="flex gap-4 border rounded-2xl p-3 bg-card">
                <div className="size-20 shrink-0 rounded-lg bg-muted overflow-hidden">
                  {i.image_url && <img src={i.image_url} alt={i.name} className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{i.name}</div>
                  <div className="text-xs text-muted-foreground">{i.sku} · MOQ {i.min_order_qty}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex items-center rounded-lg border">
                      <Button variant="ghost" size="icon" className="size-8" aria-label={`Decrease quantity of ${i.name}`} onClick={() => setQty(i.product_id, Math.max(i.min_order_qty, i.qty - 1))}>
                        <Minus className="size-3" />
                      </Button>
                      <Input
                        type="number"
                        value={i.qty}
                        onChange={(e) => setQty(i.product_id, Math.max(1, Math.min(i.stock, Number(e.target.value) || 1)))}
                        className="w-14 h-8 border-0 text-center"
                        aria-label={`Quantity of ${i.name}`}
                      />
                      <Button variant="ghost" size="icon" className="size-8" aria-label={`Increase quantity of ${i.name}`} onClick={() => setQty(i.product_id, Math.min(i.stock, i.qty + 1))}>
                        <Plus className="size-3" />
                      </Button>
                    </div>
                    <Button variant="ghost" size="icon" aria-label={`Remove ${i.name} from cart`} onClick={() => remove(i.product_id)}>
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold">{nprLabel(i.price * i.qty)}</div>
                  <div className="text-xs text-muted-foreground">{nprLabel(i.price)} / {i.unit}</div>
                </div>
              </div>
            ))}
            <div className="flex justify-between">
              <Link to="/products"><Button variant="outline">Continue shopping</Button></Link>
              <Button variant="ghost" onClick={clear}>Clear cart</Button>
            </div>
          </div>

          <div className="rounded-2xl border p-5 h-fit bg-card space-y-3 lg:sticky lg:top-24">
            <div className="font-semibold">Order summary</div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>{nprLabel(subtotal)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">VAT ({vatPct}%)</span><span>{nprLabel(vat)}</span></div>
            <div className="border-t pt-3 flex justify-between font-bold text-lg"><span>Total</span><span>{nprLabel(total)}</span></div>
            <Link to="/checkout" className="block"><Button className="w-full" size="lg">Proceed to checkout</Button></Link>
            <p className="text-xs text-muted-foreground text-center">You'll confirm your order on WhatsApp after checkout.</p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
