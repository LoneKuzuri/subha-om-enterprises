import { useCart, type CartItem } from "@/lib/cart";
import { nprLabel } from "@/lib/currency";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "@tanstack/react-router";
import { ShoppingCart, Package } from "lucide-react";
import { toast } from "sonner";

export type Product = {
  id: string;
  sku: string;
  name: string;
  name_ne?: string | null;
  wholesale_price: number;
  stock: number;
  min_order_qty: number;
  image_url: string | null;
  unit: string;
  package_size: string | null;
  featured?: boolean;
  brand?: { name: string } | null;
  category?: { name: string; name_ne?: string | null } | null;
};

export function ProductCard({ p }: { p: Product }) {
  const { add } = useCart();
  const { t, pick } = useI18n();
  const outOfStock = p.stock <= 0;
  const displayName = pick(p.name, p.name_ne);
  const displayCategory = pick(p.category?.name, p.category?.name_ne);

  function handleAdd() {
    if (outOfStock) return;
    const item: CartItem = {
      product_id: p.id,
      sku: p.sku,
      name: p.name,
      price: Number(p.wholesale_price),
      qty: p.min_order_qty,
      image_url: p.image_url,
      unit: p.unit,
      min_order_qty: p.min_order_qty,
      stock: p.stock,
    };
    add(item);
    toast.success(`${displayName} → ${t("cart")}`);
  }

  return (
    <div className="group card-editorial overflow-hidden flex flex-col">
      <Link to="/products/$sku" params={{ sku: p.sku }} className="block relative aspect-square bg-background overflow-hidden">
        {p.image_url ? (
          <img
            src={p.image_url}
            alt={displayName}
            loading="lazy"
            className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-muted-foreground">
            <Package className="size-10" />
          </div>
        )}
        {p.featured && (
          <Badge className="absolute top-0 left-0 rounded-none bg-accent text-accent-foreground text-[10px] tracking-[0.15em] uppercase">{t("featured")}</Badge>
        )}
        {outOfStock && (
          <Badge variant="destructive" className="absolute top-0 right-0 rounded-none text-[10px] tracking-[0.15em] uppercase">{t("outOfStock")}</Badge>
        )}
      </Link>
      <div className="border-t p-4 flex-1 flex flex-col gap-2">
        <div className="eyebrow truncate">
          {p.brand?.name ?? "—"} · {displayCategory ?? ""}
        </div>
        <Link to="/products/$sku" params={{ sku: p.sku }} className="font-display font-bold text-sm leading-snug line-clamp-2 hover:text-primary dark:hover:text-accent">
          {displayName}
        </Link>
        <div className="text-xs text-muted-foreground">
          {p.package_size ?? p.unit} · MOQ {p.min_order_qty}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3 border-t border-dashed">
          <div className="min-w-0">
            <div className="text-lg font-bold leading-tight tabular-nums">
              {nprLabel(p.wholesale_price)}
            </div>
            <div className="text-[10px] text-muted-foreground">per {p.unit}</div>
          </div>
          <Button size="sm" className="rounded-none shrink-0" onClick={handleAdd} disabled={outOfStock}>
            <ShoppingCart className="size-4 mr-1" /> {t("addToCart")}
          </Button>
        </div>
      </div>
    </div>
  );
}

