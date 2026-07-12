import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { uploadPublicImage } from "@/lib/storage";

type Product = {
  id?: string;
  sku: string;
  barcode?: string | null;
  name: string;
  name_ne?: string | null;
  description?: string | null;
  description_ne?: string | null;
  category_id?: string | null;
  brand_id?: string | null;
  unit: string;
  wholesale_price: number;
  retail_price?: number | null;
  stock: number;
  min_order_qty: number;
  package_size?: string | null;
  image_url?: string | null;
  featured: boolean;
  active: boolean;
};

export function ProductForm({ initial, onSaved }: { initial?: Partial<Product>; onSaved: () => void }) {
  const qc = useQueryClient();
  const { data: categories } = useQuery({
    queryKey: ["all-cats"],
    queryFn: async () => (await supabase.from("categories").select("id,name").order("name")).data ?? [],
  });
  const { data: brands } = useQuery({
    queryKey: ["all-brands"],
    queryFn: async () => (await supabase.from("brands").select("id,name").order("name")).data ?? [],
  });

  const [form, setForm] = useState<Product>({
    sku: "", name: "", unit: "pcs", wholesale_price: 0, stock: 0, min_order_qty: 1,
    featured: false, active: true, ...initial,
  } as Product);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  function upd<K extends keyof Product>(k: K, v: Product[K]) { setForm((f) => ({ ...f, [k]: v })); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = { ...form };
    let error;
    if (form.id) {
      ({ error } = await supabase.from("products").update(payload).eq("id", form.id));
    } else {
      ({ error } = await supabase.from("products").insert(payload));
    }
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Product saved");
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    onSaved();
  }

  async function uploadImage(file: File) {
    setUploading(true);
    try {
      const url = await uploadPublicImage(file, "products");
      upd("image_url", url);
      toast.success("Image uploaded");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <Card className="p-5 space-y-4">
          <div className="font-semibold">Basic info</div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>SKU *</Label><Input required value={form.sku} onChange={(e) => upd("sku", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Barcode</Label><Input value={form.barcode ?? ""} onChange={(e) => upd("barcode", e.target.value)} /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Name (English) *</Label><Input required value={form.name} onChange={(e) => upd("name", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Name (नेपाली)</Label><Input value={form.name_ne ?? ""} onChange={(e) => upd("name_ne", e.target.value)} placeholder="नेपाली नाम" /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Description (English)</Label><Textarea rows={3} value={form.description ?? ""} onChange={(e) => upd("description", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Description (नेपाली)</Label><Textarea rows={3} value={form.description_ne ?? ""} onChange={(e) => upd("description_ne", e.target.value)} /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category_id ?? "__none"} onValueChange={(v) => upd("category_id", v === "__none" ? null : v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">— None —</SelectItem>
                  {(categories ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Brand</Label>
              <Select value={form.brand_id ?? "__none"} onValueChange={(v) => upd("brand_id", v === "__none" ? null : v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">— None —</SelectItem>
                  {(brands ?? []).map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="font-semibold">Pricing & stock</div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5"><Label>Wholesale price (NPR) *</Label><Input required type="number" step="0.01" value={form.wholesale_price} onChange={(e) => upd("wholesale_price", Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Retail price</Label><Input type="number" step="0.01" value={form.retail_price ?? ""} onChange={(e) => upd("retail_price", e.target.value ? Number(e.target.value) : null)} /></div>
            <div className="space-y-1.5"><Label>Stock *</Label><Input required type="number" value={form.stock} onChange={(e) => upd("stock", Number(e.target.value))} /></div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5"><Label>Unit *</Label><Input required value={form.unit} onChange={(e) => upd("unit", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Min order qty *</Label><Input required type="number" value={form.min_order_qty} onChange={(e) => upd("min_order_qty", Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Package size</Label><Input value={form.package_size ?? ""} onChange={(e) => upd("package_size", e.target.value)} /></div>
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="p-5 space-y-4">
          <div className="font-semibold">Image</div>
          {form.image_url && <img src={form.image_url} alt="" className="w-full aspect-square object-cover rounded-lg border" />}
          <div className="space-y-1.5"><Label>Image URL</Label><Input value={form.image_url ?? ""} onChange={(e) => upd("image_url", e.target.value)} placeholder="https://..." /></div>
          <div className="space-y-1.5">
            <Label>Or upload</Label>
            <Input type="file" accept="image/*" disabled={uploading} onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])} />
            {uploading && <div className="text-xs text-muted-foreground flex items-center gap-1"><Loader2 className="size-3 animate-spin" /> Uploading…</div>}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="font-semibold">Visibility</div>
          <div className="flex items-center justify-between"><Label>Active</Label><Switch checked={form.active} onCheckedChange={(v) => upd("active", v)} /></div>
          <div className="flex items-center justify-between"><Label>Featured</Label><Switch checked={form.featured} onCheckedChange={(v) => upd("featured", v)} /></div>
        </Card>

        <Button className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 size-4 animate-spin" />} Save product</Button>
      </div>
    </form>
  );
}
