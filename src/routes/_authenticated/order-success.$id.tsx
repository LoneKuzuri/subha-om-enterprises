import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { buildWhatsAppLink } from "@/lib/whatsapp";

export const Route = createFileRoute("/_authenticated/order-success/$id")({
  component: OrderSuccess,
});

function OrderSuccess() {
  const { id } = Route.useParams();
  const { data } = useQuery({
    queryKey: ["order-success", id],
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

  const waUrl =
    order && settings
      ? buildWhatsAppLink(settings.whatsapp_number, {
          order_no: order.order_no,
          name: order.name,
          phone: order.phone,
          address: order.address,
          email: order.email ?? undefined,
          notes: order.notes ?? undefined,
          items: items.map((i) => ({ name: i.name_snapshot, qty: i.qty, price: Number(i.price), unit: "" })),
          subtotal: Number(order.subtotal),
          vat: Number(order.vat_amount),
          discount: Number(order.discount),
          grand: Number(order.grand_total),
          business: settings.business_name,
        })
      : "";

  return (
    <PublicLayout>
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <CheckCircle2 className="mx-auto size-16 text-success" />
        <h1 className="mt-4 text-3xl font-bold">Order submitted successfully</h1>
        <p className="text-muted-foreground mt-2">
          {order && (
            <>Your order <span className="font-semibold text-foreground">{order.order_no}</span> is pending confirmation.</>
          )}
        </p>
        <p className="mt-4 max-w-md mx-auto text-sm">
          Please confirm your order by sending the pre-filled WhatsApp message to our business number.
          We'll process your order as soon as it's confirmed.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
          {waUrl && (
            <a href={waUrl} target="_blank" rel="noreferrer">
              <Button size="lg" className="bg-success hover:bg-success/90 text-success-foreground">
                <MessageCircle className="size-4 mr-2" /> Open WhatsApp again
              </Button>
            </a>
          )}
          <Link to="/orders"><Button size="lg" variant="outline">View my orders</Button></Link>
        </div>
      </div>
    </PublicLayout>
  );
}
