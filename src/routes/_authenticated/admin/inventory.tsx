import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/inventory")({
  component: Inventory,
});

function Inventory() {
  const qc = useQueryClient();
  const [productId, setProductId] = useState("");
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("");

  const { data: products } = useQuery({
    queryKey: ["inv-products"],
    queryFn: async () => (await supabase.from("products").select("id,sku,name,stock,min_order_qty").order("name")).data ?? [],
  });
  const { data: movements } = useQuery({
    queryKey: ["inv-mov"],
    queryFn: async () => (await supabase.from("inventory_movements").select("*, product:products(name,sku)").order("created_at", { ascending: false }).limit(50)).data ?? [],
  });

  async function adjust() {
    if (!productId || !delta || !reason) return toast.error("Fill all fields");
    const { data: userData } = await supabase.auth.getUser();
    const p = (products ?? []).find((x) => x.id === productId);
    if (!p) return;
    const newStock = Math.max(0, p.stock + delta);
    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      supabase.from("products").update({ stock: newStock }).eq("id", productId),
      supabase.from("inventory_movements").insert({ product_id: productId, delta, reason, admin_id: userData.user?.id ?? null }),
    ]);
    if (e1 || e2) return toast.error((e1 ?? e2)!.message);
    toast.success("Stock adjusted");
    setDelta(0); setReason("");
    qc.invalidateQueries({ queryKey: ["inv-products"] });
    qc.invalidateQueries({ queryKey: ["inv-mov"] });
  }

  const lowStock = (products ?? []).filter((p) => p.stock <= 10);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Inventory</h1>

      <Card className="p-5 space-y-4">
        <div className="font-semibold">Stock adjustment</div>
        <div className="grid sm:grid-cols-4 gap-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Product</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
              <SelectContent>
                {(products ?? []).map((p) => <SelectItem key={p.id} value={p.id}>{p.name} (stock: {p.stock})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Change (+/-)</Label><Input type="number" value={delta} onChange={(e) => setDelta(Number(e.target.value))} /></div>
          <div className="space-y-1.5"><Label>Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="restock, damage..." /></div>
        </div>
        <Button onClick={adjust}>Apply adjustment</Button>
      </Card>

      <Card className="p-5">
        <div className="flex items-center gap-2 font-semibold mb-3"><AlertTriangle className="size-4 text-warning" /> Low stock ({lowStock.length})</div>
        <div className="divide-y">
          {lowStock.map((p) => (
            <div key={p.id} className="flex justify-between py-2 text-sm">
              <div>{p.name} <span className="text-muted-foreground">({p.sku})</span></div>
              <div className={p.stock === 0 ? "text-destructive font-bold" : "text-warning font-semibold"}>{p.stock}</div>
            </div>
          ))}
          {lowStock.length === 0 && <div className="text-sm text-muted-foreground">All stock levels are healthy.</div>}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-3 font-semibold border-b">Recent movements</div>
        <div className="divide-y text-sm">
          {(movements ?? []).map((m) => (
            <div key={m.id} className="flex justify-between px-5 py-2">
              <div>
                <div>{m.product?.name ?? "—"} <span className="text-muted-foreground text-xs">({m.product?.sku})</span></div>
                <div className="text-xs text-muted-foreground">{m.reason} · {new Date(m.created_at).toLocaleString()}</div>
              </div>
              <div className={`font-semibold ${m.delta < 0 ? "text-destructive" : "text-success"}`}>{m.delta > 0 ? "+" : ""}{m.delta}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
