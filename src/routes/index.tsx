import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { ProductCard, type Product } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Truck, ShieldCheck, MessageCircle, Package } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const { data: featured, isLoading } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,sku,name,wholesale_price,stock,min_order_qty,image_url,unit,package_size,featured, brand:brands(name), category:categories(name)")
        .eq("active", true)
        .eq("featured", true)
        .limit(8);
      if (error) throw error;
      return data as unknown as Product[];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["home-categories"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("id,name,slug").order("name");
      return data ?? [];
    },
  });

  return (
    <PublicLayout>
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-primary/5 via-background to-accent/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border bg-background/60 backdrop-blur px-3 py-1 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-success" /> Serving retailers across Nepal
            </div>
            <h1 className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight">
              Wholesale kirana,<br />
              <span className="text-primary">delivered to your shop.</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-lg">
              Order rice, oil, spices, snacks and household essentials at true wholesale prices.
              Confirm each order instantly on WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products">
                <Button size="lg" className="gap-2">
                  Browse products <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link to="/auth">
                <Button size="lg" variant="outline">Open a wholesale account</Button>
              </Link>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden border shadow-xl">
              <img
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200"
                alt="Wholesale kirana store"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-card border rounded-2xl p-4 shadow-lg w-56">
              <div className="text-xs text-muted-foreground">Fastest confirmation</div>
              <div className="mt-1 font-semibold flex items-center gap-2">
                <MessageCircle className="size-4 text-success" /> WhatsApp in one tap
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid sm:grid-cols-3 gap-4">
        {[
          { icon: Package, title: "40+ wholesale SKUs", desc: "Curated for Nepali kirana shops." },
          { icon: Truck, title: "Bulk-ready packaging", desc: "Sacks, cartons and cases." },
          { icon: ShieldCheck, title: "VAT-compliant invoices", desc: "Printable and PDF export." },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border bg-card p-5 flex gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
              <f.icon className="size-5" />
            </div>
            <div>
              <div className="font-semibold">{f.title}</div>
              <div className="text-sm text-muted-foreground">{f.desc}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <h2 className="text-xl font-bold mb-4">Shop by category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {(categories ?? []).map((c) => (
            <Link
              key={c.id}
              to="/products"
              search={{ category: c.slug }}
              className="rounded-xl border bg-card p-4 text-center hover:border-primary hover:bg-primary/5 transition"
            >
              <div className="text-sm font-medium">{c.name}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <div className="flex items-end justify-between mb-4">
          <h2 className="text-xl font-bold">Featured wholesale deals</h2>
          <Link to="/products" className="text-sm text-primary hover:underline">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />
              ))
            : (featured ?? []).map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </section>
    </PublicLayout>
  );
}
