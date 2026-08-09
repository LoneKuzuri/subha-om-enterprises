import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { ProductCard, type Product } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, PackageX } from "lucide-react";
import { useState } from "react";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
});

export const Route = createFileRoute("/products/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Wholesale Products — Subha Om Enterprises" },
      { name: "description", content: "Browse our full wholesale kirana catalog: rice, oils, spices, snacks, cleaning supplies and more." },
      { property: "og:title", content: "Wholesale Kirana Catalog — Subha Om Enterprises" },
      {
        property: "og:description",
        content: "Search hundreds of wholesale kirana items by category and brand, with live stock and MOQ.",
      },
      { property: "og:url", content: "https://shubha-om-enterprises.lovable.app/products" },
    ],
    links: [{ rel: "canonical", href: "https://shubha-om-enterprises.lovable.app/products" }],
  }),

  component: ProductsPage,
});

function ProductsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState(search.q ?? "");

  const { data: categories } = useQuery({
    queryKey: ["cats"],
    queryFn: async () => (await supabase.from("categories").select("id,name,slug").order("name")).data ?? [],
  });
  const { data: brands } = useQuery({
    queryKey: ["brands"],
    queryFn: async () => (await supabase.from("brands").select("id,name,slug").order("name")).data ?? [],
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ["products", search],
    queryFn: async () => {
      let query = supabase
        .from("products")
        .select(
          "id,sku,name,wholesale_price,stock,min_order_qty,image_url,unit,package_size,featured, brand:brands(name,slug), category:categories(name,slug)",
        )
        .eq("active", true)
        .order("created_at", { ascending: false });
      if (search.q) query = query.ilike("name", `%${search.q}%`);
      const { data, error } = await query;
      if (error) throw error;
      let list = (data ?? []) as unknown as (Product & {
        brand: { slug: string; name: string } | null;
        category: { slug: string; name: string } | null;
      })[];
      if (search.category) list = list.filter((p) => p.category?.slug === search.category);
      if (search.brand) list = list.filter((p) => p.brand?.slug === search.brand);
      return list;
    },
  });

  function updateSearch(patch: Partial<z.infer<typeof searchSchema>>) {
    navigate({ search: (prev: z.infer<typeof searchSchema>) => ({ ...prev, ...patch }) });
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold">Wholesale catalog</h1>
            <p className="text-muted-foreground">{products?.length ?? 0} products available</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6">
          <div className="sm:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && updateSearch({ q: q || undefined })}
              placeholder="Search products..."
              aria-label="Search products"
              className="pl-9"
            />
          </div>
          <Select
            value={search.category ?? "__all"}
            onValueChange={(v) => updateSearch({ category: v === "__all" ? undefined : v })}
          >
            <SelectTrigger aria-label="Filter by category"><SelectValue placeholder="All categories" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All categories</SelectItem>
              {(categories ?? []).map((c) => (
                <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={search.brand ?? "__all"}
            onValueChange={(v) => updateSearch({ brand: v === "__all" ? undefined : v })}
          >
            <SelectTrigger aria-label="Filter by brand"><SelectValue placeholder="All brands" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All brands</SelectItem>
              {(brands ?? []).map((b) => (
                <SelectItem key={b.id} value={b.slug}>{b.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />
            ))}
          </div>
        ) : (products?.length ?? 0) === 0 ? (
          <div className="text-center py-20 border rounded-2xl bg-muted/30">
            <PackageX className="size-10 mx-auto text-muted-foreground mb-3" />
            <div className="font-semibold">No products found</div>
            <div className="text-sm text-muted-foreground">Try adjusting your filters.</div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {(products ?? []).map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
