import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Pencil, Trash2, Package } from "lucide-react";
import { nprLabel } from "@/lib/currency";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/products/")({
  component: AdminProducts,
});

function AdminProducts() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const { data } = useQuery({
    queryKey: ["admin-products", q],
    queryFn: async () => {
      let query = supabase.from("products").select("*, brand:brands(name), category:categories(name)").order("created_at", { ascending: false });
      if (q) query = query.ilike("name", `%${q}%`);
      return (await query).data ?? [];
    },
  });

  async function toggleActive(id: string, active: boolean) {
    const { error } = await supabase.from("products").update({ active: !active }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  }
  async function del(id: string) {
    if (!confirm("Delete this product?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link to="/admin/products/new"><Button><Plus className="size-4 mr-1" /> New product</Button></Link>
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name..." className="pl-9 max-w-md" />
      </div>
      {/* Desktop table */}
      <Card className="overflow-hidden hidden md:block">
        <div className="overflow-x-auto">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-12 px-4 py-2 text-xs text-muted-foreground border-b bg-muted/30 gap-2">
              <div className="col-span-5">Product</div>
              <div className="col-span-2">Category</div>
              <div className="col-span-1 text-right">Stock</div>
              <div className="col-span-2 text-right">Price</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>
            <div className="divide-y">
              {(data ?? []).map((p) => (
                <div key={p.id} className="grid grid-cols-12 px-4 py-3 items-center gap-2 text-sm">
                  <div className="col-span-5 flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-lg bg-muted overflow-hidden shrink-0">
                      {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" /> : <div className="w-full h-full grid place-items-center text-muted-foreground"><Package className="size-4" /></div>}
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.sku} · {p.brand?.name ?? "—"}</div>
                    </div>
                    {!p.active && <Badge variant="secondary" className="ml-2">Inactive</Badge>}
                  </div>
                  <div className="col-span-2 text-xs truncate">{p.category?.name ?? "—"}</div>
                  <div className={`col-span-1 text-right ${p.stock <= 10 ? "text-warning font-semibold" : ""}`}>{p.stock}</div>
                  <div className="col-span-2 text-right font-semibold">{nprLabel(p.wholesale_price)}</div>
                  <div className="col-span-2 flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => toggleActive(p.id, p.active)}>{p.active ? "Disable" : "Enable"}</Button>
                    <Link to="/admin/products/$id" params={{ id: p.id }}><Button variant="ghost" size="icon"><Pencil className="size-4" /></Button></Link>
                    <Button variant="ghost" size="icon" onClick={() => del(p.id)}><Trash2 className="size-4 text-destructive" /></Button>
                  </div>
                </div>
              ))}
              {(data ?? []).length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No products.</div>}
            </div>
          </div>
        </div>
      </Card>

      {/* Mobile card list */}
      <div className="md:hidden space-y-3">
        {(data ?? []).map((p) => (
          <Card key={p.id} className="p-3">
            <div className="flex gap-3">
              <div className="size-14 rounded-lg bg-muted overflow-hidden shrink-0">
                {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" /> : <div className="w-full h-full grid place-items-center text-muted-foreground"><Package className="size-4" /></div>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{p.sku} · {p.brand?.name ?? "—"}</div>
                  </div>
                  {!p.active && <Badge variant="secondary" className="shrink-0">Off</Badge>}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{p.category?.name ?? "—"}</span>
                  <span className={p.stock <= 10 ? "text-warning font-semibold" : ""}>Stock: {p.stock}</span>
                  <span className="font-semibold">{nprLabel(p.wholesale_price)}</span>
                </div>
              </div>
            </div>
            <div className="mt-3 flex justify-end gap-1 border-t pt-2">
              <Button variant="ghost" size="sm" onClick={() => toggleActive(p.id, p.active)}>{p.active ? "Disable" : "Enable"}</Button>
              <Link to="/admin/products/$id" params={{ id: p.id }}><Button variant="ghost" size="icon"><Pencil className="size-4" /></Button></Link>
              <Button variant="ghost" size="icon" onClick={() => del(p.id)}><Trash2 className="size-4 text-destructive" /></Button>
            </div>
          </Card>
        ))}
        {(data ?? []).length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No products.</div>}
      </div>
    </div>
  );
}
