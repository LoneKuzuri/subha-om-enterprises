import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { nprLabel } from "@/lib/currency";
import { ORDER_STATUSES, statusColor, statusLabel } from "@/lib/order-status";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { ArrowLeft, MessageCircle, CheckCircle2, Circle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/orders/$id")({
  component: OrderDetail,
});

function OrderDetail() {
  const { id } = Route.useParams();
  const { data } = useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const { data: order } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
      const { data: items } = await supabase.from("order_items").select("*").eq("order_id", id);
      const { data: settings } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
      return { order, items: items ?? [], settings };
    },
  });

  const order = data?.order;
  const items = data?.items ?? [];
  const settings = data?.settings;

  if (!order) return <PublicLayout><div className="p-8 text-center text-muted-foreground">Loading…</div></PublicLayout>;

  const waUrl = settings ? buildWhatsAppLink(settings.whatsapp_number, {
    order_no: order.order_no, name: order.name, phone: order.phone, address: order.address,
    email: order.email ?? undefined, notes: order.notes ?? undefined,
    items: items.map((i) => ({ name: i.name_snapshot, qty: i.qty, price: Number(i.price), unit: "" })),
    subtotal: Number(order.subtotal), vat: Number(order.vat_amount),
    discount: Number(order.discount), grand: Number(order.grand_total),
    business: settings.business_name,
  }) : "";

  const currentIdx = ORDER_STATUSES.indexOf(order.status);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
        <Link to="/orders" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-4">
          <ArrowLeft className="size-4" /> Back to orders
        </Link>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">Order {order.order_no}</h1>
            <div className="text-sm text-muted-foreground">{new Date(order.created_at).toLocaleString()}</div>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={statusColor(order.status)}>{statusLabel(order.status)}</Badge>
            {waUrl && (
              <a href={waUrl} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline"><MessageCircle className="size-4 mr-1" /> WhatsApp</Button>
              </a>
            )}
          </div>
        </div>

        <div className="mt-6 rounded-2xl border p-5 bg-card">
          <div className="font-semibold mb-3">Status timeline</div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {ORDER_STATUSES.filter((s) => s !== "cancelled").map((s, idx) => {
              const done = order.status === "cancelled" ? false : idx <= currentIdx;
              return (
                <div key={s} className="flex flex-col items-center text-center gap-1">
                  {done ? <CheckCircle2 className="size-5 text-success" /> : <Circle className="size-5 text-muted-foreground" />}
                  <div className={`text-[11px] ${done ? "text-foreground" : "text-muted-foreground"}`}>{statusLabel(s)}</div>
                </div>
              );
            })}
          </div>
          {order.status === "cancelled" && <div className="mt-3 text-sm text-destructive">This order was cancelled.</div>}
        </div>

        <div className="mt-6 grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl border p-5 bg-card">
            <div className="font-semibold mb-2">Delivery</div>
            <div className="text-sm space-y-1">
              <div>{order.name}</div>
              <div className="text-muted-foreground">{order.phone}</div>
              <div className="text-muted-foreground">{order.address}</div>
              {order.email && <div className="text-muted-foreground">{order.email}</div>}
              {order.notes && <div className="pt-2 text-muted-foreground italic">"{order.notes}"</div>}
            </div>
          </div>
          <div className="rounded-2xl border p-5 bg-card">
            <div className="font-semibold mb-2">Summary</div>
            <div className="text-sm space-y-1.5">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{nprLabel(order.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">VAT</span><span>{nprLabel(order.vat_amount)}</span></div>
              {Number(order.discount) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{nprLabel(order.discount)}</span></div>}
              <div className="flex justify-between font-bold border-t pt-2"><span>Total</span><span>{nprLabel(order.grand_total)}</span></div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border bg-card overflow-hidden">
          <div className="px-5 py-3 font-semibold border-b">Items</div>
          <div className="divide-y">
            {items.map((i) => (
              <div key={i.id} className="px-5 py-3 flex justify-between text-sm">
                <div>
                  <div className="font-medium">{i.name_snapshot}</div>
                  <div className="text-muted-foreground text-xs">{i.sku_snapshot} · {i.qty} × {nprLabel(i.price)}</div>
                </div>
                <div className="font-semibold">{nprLabel(i.line_total)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
