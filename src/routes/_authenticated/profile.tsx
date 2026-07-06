import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — Subha Om Enterprises" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      const { data: prof } = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
      if (prof) {
        setName(prof.full_name ?? "");
        setPhone(prof.phone ?? "");
        setAddress(prof.address ?? "");
      }
    })();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name, phone, address })
      .eq("id", data.user.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 6) return toast.error("Password must be at least 6 characters");
    setPwBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setPwBusy(false);
    if (error) return toast.error(error.message);
    setPw("");
    toast.success("Password changed");
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-6">
        <h1 className="text-3xl font-bold">Profile</h1>
        <form onSubmit={saveProfile} className="rounded-2xl border bg-card p-5 space-y-4">
          <div className="font-semibold">Personal information</div>
          <div className="space-y-1.5"><Label>Email</Label><Input value={email} disabled /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label>Delivery address</Label><Textarea rows={3} value={address} onChange={(e) => setAddress(e.target.value)} /></div>
          <Button disabled={busy}>{busy && <Loader2 className="mr-2 size-4 animate-spin" />} Save changes</Button>
        </form>

        <form onSubmit={changePw} className="rounded-2xl border bg-card p-5 space-y-4">
          <div className="font-semibold">Change password</div>
          <div className="space-y-1.5"><Label>New password</Label><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <Button disabled={pwBusy}>{pwBusy && <Loader2 className="mr-2 size-4 animate-spin" />} Update password</Button>
        </form>
      </div>
    </PublicLayout>
  );
}
