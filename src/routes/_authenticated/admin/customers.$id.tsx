import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";
import { nprLabel } from "@/lib/currency";
import { statusColor, statusLabel } from "@/lib/order-status";

export const Route = createFileRoute("/_authenticated/admin/customers/$id")({
  component: CustomerDetail,
});

function CustomerDetail() {
  const { id } = Route.useParams();
  const { data } = useQuery({
    queryKey: ["admin-customer", id],
    queryFn: async () => {
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
      const { data: orders } = await supabase.from("orders").select("*").eq("customer_id", id).order("created_at", { ascending: false });
      return { profile, orders: orders ?? [] };
    },
  });
  const p = data?.profile;
  const orders = data?.orders ?? [];
  if (!p) return <div className="p-8 text-muted-foreground">Loading…</div>;
  return (
    <div className="space-y-4">
      <Link to="/admin/customers" className="text-sm text-muted-foreground inline-flex items-center gap-1"><ArrowLeft className="size-4" /> Back</Link>
      <h1 className="text-2xl font-bold">{p.full_name || p.email}</h1>
      <Card className="p-5 text-sm space-y-1">
        <div>Email: {p.email}</div>
        <div>Phone: {p.phone}</div>
        <div>Address: {p.address}</div>
      </Card>
      <div className="font-semibold">Order history</div>
      <Card className="divide-y">
        {orders.map((o) => (
          <Link key={o.id} to="/admin/orders/$id" params={{ id: o.id }} className="flex justify-between items-center p-4 hover:bg-muted/50">
            <div>
              <div className="font-medium">{o.order_no}</div>
              <div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</div>
            </div>
            <Badge className={statusColor(o.status)}>{statusLabel(o.status)}</Badge>
            <div className="font-semibold">{nprLabel(o.grand_total)}</div>
          </Link>
        ))}
        {orders.length === 0 && <div className="p-6 text-sm text-muted-foreground text-center">No orders.</div>}
      </Card>
    </div>
  );
}
