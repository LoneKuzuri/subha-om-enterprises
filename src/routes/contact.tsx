import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Phone, Mail, MapPin, MessageCircle, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Subha Om Enterprises" },
      { name: "description", content: "Get in touch with Subha Om Enterprises for wholesale kirana orders, pricing and support across Nepal." },
      { property: "og:title", content: "Contact — Subha Om Enterprises" },
      { property: "og:description", content: "Reach us on WhatsApp, phone or email for wholesale kirana orders." },
      { property: "og:url", content: "https://shubha-om-enterprises.lovable.app/contact" },
    ],
    links: [{ rel: "canonical", href: "https://shubha-om-enterprises.lovable.app/contact" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: "Subha Om Enterprises",
          description: "Wholesale kirana supplier serving retailers across Nepal.",
          url: "https://shubha-om-enterprises.lovable.app/contact",
          image: "https://shubha-om-enterprises.lovable.app/logo.png",
          telephone: "+9779869457208",
          address: { "@type": "PostalAddress", addressCountry: "NP" },
          openingHoursSpecification: [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
              opens: "08:00",
              closes: "19:00",
            },
          ],
          sameAs: ["https://www.facebook.com/profile.php?id=61579735013674"],
        }),
      },
    ],
  }),

  component: ContactPage,
});

function ContactPage() {
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => (await supabase.from("settings").select("*").eq("id", 1).maybeSingle()).data,
  });

  const [f, setF] = useState({ name: "", email: "", phone: "", message: "" });
  const [busy, setBusy] = useState(false);

  const whatsapp = settings?.whatsapp_number ?? "+9779869457208";
  const phone = settings?.phone ?? whatsapp;
  const email = settings?.email ?? "";
  const address = settings?.business_address ?? "Nepal";
  const waDigits = whatsapp.replace(/\D/g, "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name || !f.message) return toast.error("Please add your name and a message");
    setBusy(true);
    const text =
      `New enquiry via website\n\nName: ${f.name}\nEmail: ${f.email}\nPhone: ${f.phone}\n\n${f.message}`;
    const url = `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
    setBusy(false);
    toast.success("Opening WhatsApp…");
    setF({ name: "", email: "", phone: "", message: "" });
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-2xl">
          <div className="text-xs uppercase tracking-widest text-primary font-semibold">Contact us</div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold">Talk to Subha Om Enterprises</h1>
          <p className="mt-3 text-muted-foreground">
            For wholesale orders, product availability or pricing, reach out on WhatsApp for the fastest response, or send us a message below.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1 space-y-4">
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
                  <MessageCircle className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">WhatsApp</div>
                  <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer" className="text-sm text-muted-foreground hover:text-primary break-all">{whatsapp}</a>
                </div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
                  <Phone className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Phone</div>
                  <a href={`tel:${phone}`} className="text-sm text-muted-foreground hover:text-primary break-all">{phone}</a>
                </div>
              </div>
            </Card>
            {email && (
              <Card className="p-5">
                <div className="flex items-start gap-3">
                  <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Mail className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">Email</div>
                    <a href={`mailto:${email}`} className="text-sm text-muted-foreground hover:text-primary break-all">{email}</a>
                  </div>
                </div>
              </Card>
            )}
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
                  <MapPin className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Address</div>
                  <div className="text-sm text-muted-foreground whitespace-pre-line">{address}</div>
                </div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
                  <Clock className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Business hours</div>
                  <div className="text-sm text-muted-foreground">Sun–Fri · 8:00 AM – 7:00 PM</div>
                </div>
              </div>
            </Card>
          </div>

          <Card className="lg:col-span-2 p-6 sm:p-8">
            <h2 className="text-xl font-bold">Send a message</h2>
            <p className="mt-1 text-sm text-muted-foreground">We'll receive it directly on WhatsApp and respond quickly.</p>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="c-name">Full name</Label>
                  <Input id="c-name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-phone">Phone</Label>
                  <Input id="c-phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-email">Email</Label>
                <Input id="c-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-msg">Message</Label>
                <Textarea id="c-msg" rows={6} required value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Tell us what you need (products, quantities, delivery location)…" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy}>
                  <MessageCircle className="size-4 mr-1" /> Send on WhatsApp
                </Button>
                <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer">
                  <Button type="button" variant="outline">Chat now</Button>
                </a>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
}
