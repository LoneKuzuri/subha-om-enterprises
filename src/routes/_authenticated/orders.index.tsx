import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { nprLabel } from "@/lib/currency";
import { statusLabel, statusColor } from "@/lib/order-status";
import { PackageX } from "lucide-react";

export const Route = createFileRoute("/_authenticated/orders/")({
  head: () => ({ meta: [{ title: "My Orders — Subha Om Enterprises" }] }),
  component: MyOrders,
});

function MyOrders() {
  const { data, isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return [];
      const { data } = await supabase
        .from("orders")
        .select("id,order_no,status,grand_total,created_at")
        .eq("customer_id", userData.user.id)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
        <h1 className="text-3xl font-bold mb-6">My orders</h1>
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
        ) : (data?.length ?? 0) === 0 ? (
          <div className="text-center py-20 border rounded-2xl bg-muted/30">
            <PackageX className="size-10 mx-auto text-muted-foreground mb-3" />
            <div className="font-semibold">No orders yet</div>
            <Link to="/products" className="text-sm text-primary hover:underline">Start shopping →</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {(data ?? []).map((o) => (
              <Link key={o.id} to="/orders/$id" params={{ id: o.id }}
                className="flex items-center justify-between gap-4 border rounded-2xl p-4 bg-card hover:border-primary transition">
                <div>
                  <div className="font-semibold">{o.order_no}</div>
                  <div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</div>
                </div>
                <Badge className={statusColor(o.status)}>{statusLabel(o.status)}</Badge>
                <div className="font-semibold">{nprLabel(o.grand_total)}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
