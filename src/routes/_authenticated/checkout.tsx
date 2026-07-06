import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { useCart } from "@/lib/cart";
import { nprLabel } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, MessageCircle } from "lucide-react";
import { buildWhatsAppLink } from "@/lib/whatsapp";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({ meta: [{ title: "Checkout — Subha Om Enterprises" }] }),
  component: Checkout,
});

function Checkout() {
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => (await supabase.from("settings").select("*").eq("id", 1).maybeSingle()).data,
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [discount, setDiscount] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        setEmail(data.user.email ?? "");
        const { data: prof } = await supabase.from("profiles").select("full_name,phone,address").eq("id", data.user.id).maybeSingle();
        if (prof) {
          setName(prof.full_name ?? "");
          setPhone(prof.phone ?? "");
          setAddress(prof.address ?? "");
        }
      }
    });
  }, []);

  const vatPct = Number(settings?.vat_percent ?? 13);
  const vatAmt = Math.round(subtotal * vatPct) / 100;
  const grand = subtotal + vatAmt - discount;

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return toast.error("Cart is empty");
    if (!name || !phone || !address) return toast.error("Name, phone, and address are required");
    setBusy(true);
    const { data, error } = await supabase.rpc("create_order", {
      _name: name,
      _phone: phone,
      _address: address,
      _email: email || undefined,
      _notes: notes || undefined,
      _items: items.map((i) => ({ product_id: i.product_id, qty: i.qty })),
      _vat_percent: vatPct,
      _discount: discount,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return toast.error("Order failed");

    const waNumber = settings?.whatsapp_number ?? "+9779869457208";
    const waUrl = buildWhatsAppLink(waNumber, {
      order_no: row.order_no,
      name, phone, address, email, notes,
      items: items.map((i) => ({ name: i.name, qty: i.qty, price: i.price, unit: i.unit })),
      subtotal, vat: vatAmt, discount, grand,
      business: settings?.business_name ?? "Subha Om Enterprises",
    });
    window.open(waUrl, "_blank");
    clear();
    toast.success("Order placed. Confirm on WhatsApp.");
    navigate({ to: "/order-success/$id", params: { id: row.id } });
  }

  if (items.length === 0) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold">Your cart is empty</h1>
          <Button className="mt-4" onClick={() => navigate({ to: "/products" })}>Browse products</Button>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <h1 className="text-3xl font-bold mb-6">Checkout</h1>
        <form onSubmit={placeOrder} className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border bg-card p-5 space-y-4">
              <div className="font-semibold">Delivery details</div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label>Full name *</Label><Input required value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div className="space-y-1.5"><Label>Phone *</Label><Input required value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              </div>
              <div className="space-y-1.5"><Label>Delivery address *</Label><Textarea required rows={3} value={address} onChange={(e) => setAddress(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Email (optional)</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Order notes</Label><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery time, special instructions..." /></div>
            </div>

            <div className="rounded-2xl border bg-card p-5">
              <div className="font-semibold mb-3">Items ({items.length})</div>
              <div className="space-y-2 text-sm">
                {items.map((i) => (
                  <div key={i.product_id} className="flex justify-between gap-4">
                    <div className="truncate">{i.name} <span className="text-muted-foreground">× {i.qty}</span></div>
                    <div className="shrink-0 font-medium">{nprLabel(i.price * i.qty)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-5 h-fit space-y-3 lg:sticky lg:top-24">
            <div className="font-semibold">Order summary</div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>{nprLabel(subtotal)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">VAT ({vatPct}%)</span><span>{nprLabel(vatAmt)}</span></div>
            <div className="space-y-1.5">
              <Label className="text-xs">Discount (NPR)</Label>
              <Input type="number" min={0} value={discount} onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div className="border-t pt-3 flex justify-between font-bold text-lg"><span>Total</span><span>{nprLabel(grand)}</span></div>
            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <MessageCircle className="mr-2 size-4" />}
              Place order & open WhatsApp
            </Button>
            <p className="text-xs text-muted-foreground text-center">Your order will be sent to our WhatsApp for confirmation.</p>
          </div>
        </form>
      </div>
    </PublicLayout>
  );
}
