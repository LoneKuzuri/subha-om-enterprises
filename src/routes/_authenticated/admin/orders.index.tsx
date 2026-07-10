import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nprLabel } from "@/lib/currency";
import { ORDER_STATUSES, statusColor, statusLabel } from "@/lib/order-status";
import { useState } from "react";
import { Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/orders/")({
  component: AdminOrders,
});

function AdminOrders() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("__all");

  const { data } = useQuery({
    queryKey: ["admin-orders", q, status],
    queryFn: async () => {
      let query = supabase
        .from("orders")
        .select("id,order_no,name,phone,grand_total,status,created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      if (status !== "__all") query = query.eq("status", status as never);
      const { data } = await query;
      let list = data ?? [];
      if (q) {
        const t = q.toLowerCase();
        list = list.filter((o) => o.order_no.toLowerCase().includes(t) || o.name.toLowerCase().includes(t) || o.phone.toLowerCase().includes(t));
      }
      return list;
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Orders</h1>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no, name, phone..." className="pl-9" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">All statuses</SelectItem>
            {ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{statusLabel(s)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Desktop table */}
      <Card className="overflow-hidden hidden md:block">
        <div className="overflow-x-auto">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-12 gap-2 px-4 py-2 text-xs font-medium text-muted-foreground border-b bg-muted/30">
              <div className="col-span-3">Order</div>
              <div className="col-span-3">Customer</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2 text-right">Total</div>
              <div className="col-span-2 text-right">Date</div>
            </div>
            <div className="divide-y">
              {(data ?? []).map((o) => (
                <Link key={o.id} to="/admin/orders/$id" params={{ id: o.id }} className="grid grid-cols-12 gap-2 px-4 py-3 items-center hover:bg-muted/50 text-sm">
                  <div className="col-span-3 font-medium">{o.order_no}</div>
                  <div className="col-span-3 truncate"><div>{o.name}</div><div className="text-xs text-muted-foreground">{o.phone}</div></div>
                  <div className="col-span-2"><Badge className={statusColor(o.status)}>{statusLabel(o.status)}</Badge></div>
                  <div className="col-span-2 text-right font-semibold">{nprLabel(o.grand_total)}</div>
                  <div className="col-span-2 text-right text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString()}</div>
                </Link>
              ))}
              {(data ?? []).length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No orders match.</div>}
            </div>
          </div>
        </div>
      </Card>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {(data ?? []).map((o) => (
          <Link key={o.id} to="/admin/orders/$id" params={{ id: o.id }} className="block">
            <Card className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{o.order_no}</div>
                  <div className="text-sm truncate">{o.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{o.phone}</div>
                </div>
                <Badge className={`${statusColor(o.status)} shrink-0`}>{statusLabel(o.status)}</Badge>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString()}</span>
                <span className="font-semibold">{nprLabel(o.grand_total)}</span>
              </div>
            </Card>
          </Link>
        ))}
        {(data ?? []).length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No orders match.</div>}
      </div>
    </div>
  );
}
