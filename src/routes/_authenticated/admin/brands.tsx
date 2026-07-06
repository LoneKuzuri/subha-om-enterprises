import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/brands")({
  component: BrandsAdmin,
});

function slugify(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

function BrandsAdmin() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const { data } = useQuery({
    queryKey: ["admin-brands"],
    queryFn: async () => (await supabase.from("brands").select("*").order("name")).data ?? [],
  });
  async function add() {
    if (!name) return;
    const { error } = await supabase.from("brands").insert({ name, slug: slugify(name) });
    if (error) return toast.error(error.message);
    setName(""); qc.invalidateQueries({ queryKey: ["admin-brands"] });
  }
  async function del(id: string) {
    if (!confirm("Delete?")) return;
    const { error } = await supabase.from("brands").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["admin-brands"] });
  }
  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-bold">Brands</h1>
      <div className="flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New brand name" />
        <Button onClick={add}><Plus className="size-4 mr-1" /> Add</Button>
      </div>
      <Card className="divide-y">
        {(data ?? []).map((b) => (
          <div key={b.id} className="flex items-center justify-between p-3">
            <div><div className="font-medium">{b.name}</div><div className="text-xs text-muted-foreground">{b.slug}</div></div>
            <Button variant="ghost" size="icon" onClick={() => del(b.id)}><Trash2 className="size-4 text-destructive" /></Button>
          </div>
        ))}
      </Card>
    </div>
  );
}
