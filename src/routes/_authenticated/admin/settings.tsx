import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["settings-admin"],
    queryFn: async () => (await supabase.from("settings").select("*").eq("id", 1).maybeSingle()).data,
  });
  const [f, setF] = useState({ business_name: "", business_address: "", phone: "", email: "", whatsapp_number: "", logo_url: "", vat_percent: 13, invoice_footer: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setF({
      business_name: data.business_name ?? "",
      business_address: data.business_address ?? "",
      phone: data.phone ?? "",
      email: data.email ?? "",
      whatsapp_number: data.whatsapp_number ?? "",
      logo_url: data.logo_url ?? "",
      vat_percent: Number(data.vat_percent ?? 13),
      invoice_footer: data.invoice_footer ?? "",
    });
  }, [data]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("settings").update(f).eq("id", 1);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["settings-admin"] });
    qc.invalidateQueries({ queryKey: ["settings"] });
  }

  return (
    <form onSubmit={save} className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-bold">Business settings</h1>
      <Card className="p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5"><Label>Business name</Label><Input value={f.business_name} onChange={(e) => setF({ ...f, business_name: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>WhatsApp number</Label><Input value={f.whatsapp_number} onChange={(e) => setF({ ...f, whatsapp_number: e.target.value })} placeholder="+9779..." /></div>
        </div>
        <div className="space-y-1.5"><Label>Address</Label><Textarea rows={2} value={f.business_address} onChange={(e) => setF({ ...f, business_address: e.target.value })} /></div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5"><Label>Phone</Label><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5"><Label>Logo URL</Label><Input value={f.logo_url} onChange={(e) => setF({ ...f, logo_url: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>VAT %</Label><Input type="number" step="0.01" value={f.vat_percent} onChange={(e) => setF({ ...f, vat_percent: Number(e.target.value) })} /></div>
        </div>
        <div className="space-y-1.5"><Label>Invoice footer</Label><Textarea rows={2} value={f.invoice_footer} onChange={(e) => setF({ ...f, invoice_footer: e.target.value })} /></div>
      </Card>
      <Button disabled={busy}>{busy && <Loader2 className="mr-2 size-4 animate-spin" />} Save settings</Button>
    </form>
  );
}
