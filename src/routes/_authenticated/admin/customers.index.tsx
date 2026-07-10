import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/customers/")({
  component: CustomersAdmin,
});

function CustomersAdmin() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const { data } = useQuery({
    queryKey: ["admin-customers", q],
    queryFn: async () => {
      let query = supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (q) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%,phone.ilike.%${q}%`);
      return (await query).data ?? [];
    },
  });
  async function toggle(id: string, disabled: boolean) {
    const { error } = await supabase.from("profiles").update({ disabled: !disabled }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["admin-customers"] });
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Customers</h1>
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers..." />
      </div>
      <Card className="divide-y">
        {(data ?? []).map((c) => (
          <div key={c.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 gap-3">
            <div className="min-w-0">
              <div className="font-medium truncate">{c.full_name || "—"}</div>
              <div className="text-xs text-muted-foreground truncate">{c.email} · {c.phone}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {c.disabled && <Badge variant="destructive">Disabled</Badge>}
              <Link to="/admin/customers/$id" params={{ id: c.id }}><Button variant="outline" size="sm">View</Button></Link>
              <Button variant="ghost" size="sm" onClick={() => toggle(c.id, c.disabled)}>{c.disabled ? "Enable" : "Disable"}</Button>
            </div>
          </div>
        ))}
        {(data ?? []).length === 0 && <div className="p-6 text-sm text-muted-foreground text-center">No customers.</div>}
      </Card>
    </div>
  );
}
