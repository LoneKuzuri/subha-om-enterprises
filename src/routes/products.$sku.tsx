import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { nprLabel } from "@/lib/currency";
import { useCart } from "@/lib/cart";
import { useState, useEffect } from "react";
import { ArrowLeft, Minus, Plus, ShoppingCart, Package } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/products/$sku")({
  loader: async ({ params }) => {
    const { data } = await supabase
      .from("products")
      .select("sku,name,description,wholesale_price,image_url,unit,stock")
      .eq("sku", params.sku)
      .maybeSingle();
    return { seo: data };
  },
  head: ({ params, loaderData }) => {
    const p = loaderData?.seo;
    const url = `https://shubha-om-enterprises.lovable.app/products/${params.sku}`;
    const title = p ? `${p.name} — Wholesale Price | Subha Om Enterprises` : "Product — Subha Om Enterprises";
    const description = p
      ? `${p.name} at wholesale rates from Subha Om Enterprises. ${(p.description ?? "").slice(0, 100)} Order online and confirm on WhatsApp.`.replace(/\s+/g, " ").trim()
      : "Wholesale kirana product from Subha Om Enterprises, Nepal.";
    return {
      meta: [
        { title },
        { name: "description", content: description.slice(0, 158) },
        { property: "og:title", content: title },
        { property: "og:description", content: description.slice(0, 158) },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        ...(p?.image_url?.startsWith("https://")
          ? [
              { property: "og:image", content: p.image_url },
              { name: "twitter:image", content: p.image_url },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: p
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Product",
                name: p.name,
                description: p.description ?? undefined,
                image: p.image_url ?? undefined,
                sku: p.sku,
                brand: { "@type": "Brand", name: "Subha Om Enterprises" },
                offers: {
                  "@type": "Offer",
                  price: Number(p.wholesale_price),
                  priceCurrency: "NPR",
                  url,
                  availability:
                    (p.stock ?? 0) > 0
                      ? "https://schema.org/InStock"
                      : "https://schema.org/OutOfStock",
                },
              }),
            },
          ]
        : [],
    };
  },
  component: ProductDetail,
});


function ProductDetail() {
  const { sku } = Route.useParams();
  const { add } = useCart();

  const { data: product, isLoading, error } = useQuery({
    queryKey: ["product", sku],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id,sku,barcode,name,description,wholesale_price,retail_price,stock,min_order_qty,image_url,unit,package_size,featured,active, brand:brands(name), category:categories(name)",
        )
        .eq("sku", sku)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

  const [qty, setQty] = useState(1);
  useEffect(() => {
    if (product) setQty(product.min_order_qty);
  }, [product]);

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 grid md:grid-cols-2 gap-8">
          <Skeleton className="aspect-square rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (error || !product) return null;

  function handleAdd() {
    if (!product) return;
    add({
      product_id: product.id,
      sku: product.sku,
      name: product.name,
      price: Number(product.wholesale_price),
      qty,
      image_url: product.image_url,
      unit: product.unit,
      min_order_qty: product.min_order_qty,
      stock: product.stock,
    });
    toast.success(`${qty} × ${product.name} added to cart`);
  }

  const outOfStock = product.stock <= 0;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <Link to="/products" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> Back to products
        </Link>
        <div className="grid md:grid-cols-2 gap-8">
          <div className="aspect-square rounded-2xl overflow-hidden border bg-muted/40 p-4">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="w-full h-full object-contain" />
            ) : (
              <div className="w-full h-full grid place-items-center text-muted-foreground">
                <Package className="size-16" />
              </div>
            )}
          </div>
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              {product.featured && <Badge className="bg-accent text-accent-foreground">Featured</Badge>}
              {product.category && <Badge variant="secondary">{product.category.name}</Badge>}
              {product.brand && <Badge variant="outline">{product.brand.name}</Badge>}
            </div>
            <h1 className="text-3xl font-bold">{product.name}</h1>
            <p className="text-muted-foreground">{product.description}</p>

            <div className="rounded-2xl border p-4 space-y-3 bg-card">
              <div className="flex items-baseline gap-3">
                <div className="text-3xl font-bold text-primary">{nprLabel(product.wholesale_price)}</div>
                <div className="text-sm text-muted-foreground">wholesale / {product.unit}</div>
              </div>
              {product.retail_price && (
                <div className="text-sm text-muted-foreground">
                  Retail: <span className="line-through">{nprLabel(product.retail_price)}</span>
                </div>
              )}
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div><div className="text-muted-foreground">SKU</div><div className="font-medium">{product.sku}</div></div>
                <div><div className="text-muted-foreground">Pack</div><div className="font-medium">{product.package_size ?? product.unit}</div></div>
                <div><div className="text-muted-foreground">MOQ</div><div className="font-medium">{product.min_order_qty}</div></div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                {outOfStock ? (
                  <Badge variant="destructive">Out of stock</Badge>
                ) : (
                  <Badge variant="secondary" className="bg-success/15 text-success">
                    {product.stock} in stock
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <div className="flex items-center rounded-lg border">
                  <Button variant="ghost" size="icon" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(product.min_order_qty, q - 1))}>
                    <Minus className="size-4" />
                  </Button>
                  <Input
                    className="w-16 border-0 text-center"
                    aria-label="Quantity"
                    type="number"
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))}
                  />
                  <Button variant="ghost" size="icon" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(product.stock, q + 1))}>
                    <Plus className="size-4" />
                  </Button>
                </div>
                <Button className="flex-1" onClick={handleAdd} disabled={outOfStock}>
                  <ShoppingCart className="size-4 mr-2" /> Add to cart · {nprLabel(qty * Number(product.wholesale_price))}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
