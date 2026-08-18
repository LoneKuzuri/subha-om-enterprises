import { Link } from "@tanstack/react-router";
import { ShoppingCart, Moon, Sun, User, LogOut, LayoutDashboard, Menu, Languages, Facebook } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { useCart } from "@/lib/cart";
import { useTheme } from "@/lib/use-theme";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BrandLockup, BrandMark } from "@/components/brand-logo";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61579735013674";

export function SiteHeader() {
  const { user, isAdmin } = useAuth();
  const { count } = useCart();
  const { dark, toggle } = useTheme();
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">

        <Link to="/" className="shrink-0">
          <BrandLockup
            subtitle={lang === "ne" ? "थोक किराना" : "Wholesale Kirana"}
            className="[&>span:last-child]:hidden sm:[&>span:last-child]:block"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-4">
          {[
            { to: "/", label: t("home"), exact: true },
            { to: "/products", label: t("products") },
            { to: "/contact", label: t("contact") },
            ...(user ? [{ to: "/orders", label: t("myOrders") }] : []),
          ].map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="relative px-3 py-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary dark:hover:text-accent"
              activeProps={{ className: "text-primary dark:text-accent after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:rule-gold" }}
              activeOptions={l.exact ? { exact: true } : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>


        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-1 px-2" aria-label={t("language")}>
                <Languages className="size-4" />
                <span className="text-xs font-semibold uppercase">{lang}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setLang("en")}>English</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLang("ne")}>नेपाली</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>

          <Link to="/cart" aria-label={t("cart")}>
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingCart className="size-4" />
              {count > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 min-w-5 rounded-full px-1 text-[10px]">
                  {count}
                </Badge>
              )}
            </Button>
          </Link>

          {user ? (
            <DropdownMenu open={open} onOpenChange={setOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <User className="size-4" />
                  <span className="hidden sm:inline max-w-32 truncate">{user.email}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isAdmin && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/admin" className="flex items-center gap-2">
                        <LayoutDashboard className="size-4" /> {t("adminDashboard")}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem asChild><Link to="/orders">{t("myOrders")}</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/profile">{t("profile")}</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await supabase.auth.signOut();
                    window.location.href = "/";
                  }}
                >
                  <LogOut className="size-4 mr-2" /> {t("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/auth">
              <Button size="sm">{t("signIn")}</Button>
            </Link>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label={t("menu")}>
                <Menu className="size-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle>{t("menu")}</SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1">
                <Link to="/" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">{t("home")}</Link>
                <Link to="/products" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">{t("products")}</Link>
                <Link to="/contact" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">{t("contact")}</Link>
                <Link to="/cart" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">{t("cart")} {count > 0 && <Badge className="ml-1">{count}</Badge>}</Link>
                {user && <Link to="/orders" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">{t("myOrders")}</Link>}
                {user && <Link to="/profile" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">{t("profile")}</Link>}
                {isAdmin && <Link to="/admin" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">{t("adminDashboard")}</Link>}
                {!user && <Link to="/auth" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">{t("signIn")}</Link>}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <div className="h-px w-full rule-gold opacity-60" />
    </header>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-16 surface-royal">
      <div className="h-px w-full rule-gold" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 text-sm flex flex-col sm:flex-row justify-between gap-6">
        <div className="flex gap-3">
          <BrandMark className="size-12" />
          <div>
            <div className="font-display text-lg font-bold text-gold">Subha Om Enterprises</div>
            <div className="opacity-70">{t("tagline")}</div>
          </div>
        </div>
        <div className="flex flex-col sm:items-end gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase tracking-[0.18em] opacity-70">{t("followUs")}</span>
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="inline-flex size-9 items-center justify-center rounded-full border border-accent/40 text-accent hover:bg-accent hover:text-accent-foreground transition"
            >
              <Facebook className="size-4" />
            </a>
          </div>
          <div className="text-xs opacity-60">© {new Date().getFullYear()} Subha Om Enterprises. {t("allRights")}</div>
        </div>

      </div>
    </footer>
  );
}
