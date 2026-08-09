import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { ProductCard, type Product } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Truck, ShieldCheck, MessageCircle, Package, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import shopFront from "@/assets/shop-front.jpg.asset.json";
import { BrandMark } from "@/components/brand-logo";
import { StorageImage } from "@/components/storage-image";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Wholesale Kirana Supplier in Nepal | Subha Om Enterprises" },
      {
        name: "description",
        content:
          "Buy rice, oils, spices, snacks and household essentials at wholesale rates. Retailer-friendly MOQs, fast delivery and WhatsApp order confirmation.",
      },
      { property: "og:title", content: "Wholesale Kirana Supplier in Nepal | Subha Om Enterprises" },
      {
        property: "og:description",
        content: "Wholesale rates for retailers across Nepal — order online, confirm on WhatsApp.",
      },
      { property: "og:url", content: "https://shubha-om-enterprises.lovable.app/" },
    ],
    links: [{ rel: "canonical", href: "https://shubha-om-enterprises.lovable.app/" }],
  }),
  component: Home,
});


function Home() {
  const { t, pick, lang } = useI18n();
  const { data: featured, isLoading } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,sku,name,name_ne,wholesale_price,stock,min_order_qty,image_url,unit,package_size,featured, brand:brands(name), category:categories(name,name_ne)")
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
      const { data } = await supabase.from("categories").select("id,name,name_ne,slug").order("name");
      return data ?? [];
    },
  });

  const { data: gallery } = useQuery({
    queryKey: ["home-gallery"],
    queryFn: async () => {
      const { data } = await supabase
        .from("gallery_images")
        .select("id,image_url,caption,caption_ne")
        .eq("active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(8);
      return data ?? [];
    },
  });

  const [lightbox, setLightbox] = useState<{ url: string; caption: string } | null>(null);

  return (
    <PublicLayout>
      <section className="relative overflow-hidden surface-royal">
        <div
          className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full opacity-[0.07] blur-2xl rule-gold"
          aria-hidden
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-white/5 px-3 py-1 text-xs text-accent">
              <span className="size-1.5 rounded-full bg-accent" /> {t("heroBadge")}
            </div>
            <h1 className="mt-5 font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05]">
              {t("heroTitle1")}<br />
              <span className="text-gold">{t("heroTitle2")}</span>
            </h1>
            <div className="mt-6 h-px w-24 rule-gold" />
            <p className="mt-5 text-lg opacity-75 max-w-lg">{t("heroSubtitle")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products">
                <Button size="lg" className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90">
                  {t("browseProducts")} <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link to="/auth">
                <Button size="lg" variant="outline" className="border-accent/40 bg-transparent text-accent hover:bg-accent hover:text-accent-foreground">
                  {t("openAccount")}
                </Button>
              </Link>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-accent/25 shadow-royal bg-muted">
              <img
                src={shopFront.url}
                alt="Subha Om Enterprises storefront"
                className="w-full h-full object-cover"
              />
            </div>
            <BrandMark className="absolute -top-8 -right-6 size-24 shadow-royal" />
            <div className="absolute -bottom-6 -left-6 bg-card text-card-foreground border rounded-2xl p-4 shadow-lg w-56">
              <div className="text-xs text-muted-foreground">{t("fastest")}</div>
              <div className="mt-1 font-semibold flex items-center gap-2">
                <MessageCircle className="size-4 text-success" /> {t("waTap")}
              </div>
            </div>
          </div>
        </div>
        <div className="h-px w-full rule-gold" />
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid sm:grid-cols-3 gap-4">
        {[
          { icon: Package, title: t("feat1Title"), desc: t("feat1Desc") },
          { icon: Truck, title: t("feat2Title"), desc: t("feat2Desc") },
          { icon: ShieldCheck, title: t("feat3Title"), desc: t("feat3Desc") },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border bg-card p-5 flex gap-3 transition hover:border-accent/60 hover:shadow-royal">
            <div className="grid size-10 place-items-center rounded-xl bg-primary text-accent shrink-0">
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
        <h2 className="font-display text-3xl font-bold mb-4">{t("shopByCategory")}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {(categories ?? []).map((c: { id: string; name: string; name_ne?: string | null; slug: string }) => (
            <Link
              key={c.id}
              to="/products"
              search={{ category: c.slug }}
              className="rounded-xl border bg-card p-4 text-center hover:border-primary hover:bg-primary/5 transition"
            >
              <div className="text-sm font-medium">{pick(c.name, c.name_ne)}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <div className="flex items-end justify-between mb-4">
          <h2 className="font-display text-3xl font-bold">{t("featuredDeals")}</h2>
          <Link to="/products" className="text-sm text-primary hover:underline">
            {t("viewAll")} →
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

      {(gallery ?? []).length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
          <div className="mb-4">
            <h2 className="font-display text-3xl font-bold">{t("gallery")}</h2>
            <p className="text-sm text-muted-foreground">{t("gallerySubtitle")}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {gallery!.map((g) => {
              const cap = pick(g.caption, g.caption_ne) || "";
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setLightbox({ url: g.image_url, caption: cap })}
                  className="group relative aspect-square overflow-hidden rounded-xl border bg-muted"
                >
                  <StorageImage
                    src={g.image_url}
                    alt={cap || "Subha Om Enterprises wholesale kirana shop photo"}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  {cap && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 text-left text-xs text-white opacity-0 group-hover:opacity-100 transition">
                      {cap}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lang === "ne" ? "ठूलो तस्बिर" : "Enlarged image"}
        >
          <button
            type="button"
            className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            onClick={() => setLightbox(null)}
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
          <div className="max-w-5xl max-h-[90vh] flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <StorageImage src={lightbox.url} alt={lightbox.caption || "Subha Om Enterprises wholesale kirana shop photo"} className="max-h-[80vh] max-w-full object-contain rounded-lg" />
            {lightbox.caption && <div className="text-white text-sm text-center">{lightbox.caption}</div>}
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
