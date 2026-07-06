import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { nprLabel } from "@/lib/currency";
import { statusColor, statusLabel } from "@/lib/order-status";
import { Link } from "@tanstack/react-router";
import { ShoppingBag, Package, Users, Clock, TrendingUp, AlertTriangle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { format, subDays, startOfMonth } from "date-fns";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { data } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const monthStart = startOfMonth(now).toISOString();
      const chartFrom = subDays(now, 13).toISOString();

      const [ordersToday, ordersPending, ordersConfirmed, orders30d, productsCount, customersCount, lowStock, recent] =
        await Promise.all([
          supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", todayStart),
          supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending_confirmation"),
          supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "confirmed"),
          supabase.from("orders").select("grand_total,created_at,status").gte("created_at", chartFrom),
          supabase.from("products").select("id", { count: "exact", head: true }),
          supabase.from("profiles").select("id", { count: "exact", head: true }),
          supabase.from("products").select("id,name,stock,min_order_qty,sku").lte("stock", 10).order("stock").limit(6),
          supabase.from("orders").select("id,order_no,name,grand_total,status,created_at").order("created_at", { ascending: false }).limit(6),
        ]);

      const monthly = (orders30d.data ?? []).filter((o) => o.created_at >= monthStart);
      const monthlyRevenue = monthly.reduce((a, o) => a + Number(o.grand_total), 0);

      // 14-day chart
      const chart: { day: string; orders: number; revenue: number }[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = subDays(now, i);
        const key = format(d, "MMM d");
        chart.push({ day: key, orders: 0, revenue: 0 });
      }
      (orders30d.data ?? []).forEach((o) => {
        const key = format(new Date(o.created_at), "MMM d");
        const bucket = chart.find((b) => b.day === key);
        if (bucket) {
          bucket.orders += 1;
          bucket.revenue += Number(o.grand_total);
        }
      });

      return {
        ordersToday: ordersToday.count ?? 0,
        ordersPending: ordersPending.count ?? 0,
        ordersConfirmed: ordersConfirmed.count ?? 0,
        monthlyOrders: monthly.length,
        monthlyRevenue,
        productsCount: productsCount.count ?? 0,
        customersCount: customersCount.count ?? 0,
        lowStock: lowStock.data ?? [],
        recent: recent.data ?? [],
        chart,
      };
    },
  });

  const stats = [
    { label: "Orders today", value: data?.ordersToday ?? 0, icon: ShoppingBag, tone: "text-primary" },
    { label: "Pending", value: data?.ordersPending ?? 0, icon: Clock, tone: "text-warning" },
    { label: "Confirmed", value: data?.ordersConfirmed ?? 0, icon: TrendingUp, tone: "text-success" },
    { label: "Monthly revenue", value: nprLabel(data?.monthlyRevenue ?? 0), icon: TrendingUp, tone: "text-accent" },
    { label: "Products", value: data?.productsCount ?? 0, icon: Package, tone: "text-primary" },
    { label: "Customers", value: data?.customersCount ?? 0, icon: Users, tone: "text-primary" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your wholesale business.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">{s.label}</div>
                <s.icon className={`size-4 ${s.tone}`} />
              </div>
              <div className="mt-2 text-xl font-bold truncate">{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Sales — last 14 days</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.chart ?? []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="day" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip formatter={(v: number) => nprLabel(v)} />
                  <Bar dataKey="revenue" fill="var(--color-primary)" radius={[6,6,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4 text-warning" /> Low stock</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.lowStock ?? []).length === 0 && <div className="text-sm text-muted-foreground">All good.</div>}
            {(data?.lowStock ?? []).map((p) => (
              <div key={p.id} className="flex justify-between text-sm">
                <div className="truncate mr-2">{p.name}</div>
                <Badge variant={p.stock === 0 ? "destructive" : "outline"}>{p.stock}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent orders</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {(data?.recent ?? []).map((o) => (
              <Link key={o.id} to="/admin/orders/$id" params={{ id: o.id }} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/50">
                <div className="min-w-0">
                  <div className="font-medium">{o.order_no} · {o.name}</div>
                  <div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</div>
                </div>
                <Badge className={statusColor(o.status)}>{statusLabel(o.status)}</Badge>
                <div className="font-semibold">{nprLabel(o.grand_total)}</div>
              </Link>
            ))}
            {(data?.recent ?? []).length === 0 && <div className="p-5 text-sm text-muted-foreground">No orders yet.</div>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
