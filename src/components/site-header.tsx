import { Link } from "@tanstack/react-router";
import { ShoppingCart, Moon, Sun, User, LogOut, LayoutDashboard, Menu } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { useCart } from "@/lib/cart";
import { useTheme } from "@/lib/use-theme";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function SiteHeader() {
  const { user, isAdmin } = useAuth();
  const { count } = useCart();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground font-bold shadow-sm">
            SO
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-bold leading-tight">Subha Om Enterprises</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Wholesale Kirana
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-4">
          <Link
            to="/"
            className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md"
            activeProps={{ className: "text-foreground" }}
            activeOptions={{ exact: true }}
          >
            Home
          </Link>
          <Link
            to="/products"
            className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md"
            activeProps={{ className: "text-foreground" }}
          >
            Products
          </Link>
          <Link
            to="/contact"
            className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md"
            activeProps={{ className: "text-foreground" }}
          >
            Contact
          </Link>
          {user && (
            <Link
              to="/orders"
              className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md"
              activeProps={{ className: "text-foreground" }}
            >
              My Orders
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>

          <Link to="/cart" aria-label="Cart">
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
                        <LayoutDashboard className="size-4" /> Admin Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem asChild>
                  <Link to="/orders">My Orders</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/profile">Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await supabase.auth.signOut();
                    window.location.href = "/";
                  }}
                >
                  <LogOut className="size-4 mr-2" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/auth">
              <Button size="sm">Sign in</Button>
            </Link>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="size-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1">
                <Link to="/" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">Home</Link>
                <Link to="/products" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">Products</Link>
                <Link to="/contact" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">Contact</Link>
                <Link to="/cart" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">Cart {count > 0 && <Badge className="ml-1">{count}</Badge>}</Link>
                {user && <Link to="/orders" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">My Orders</Link>}
                {user && <Link to="/profile" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">Profile</Link>}
                {isAdmin && <Link to="/admin" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">Admin Dashboard</Link>}
                {!user && <Link to="/auth" className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">Sign in</Link>}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 text-sm text-muted-foreground flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <div className="font-semibold text-foreground">Subha Om Enterprises</div>
          <div>Wholesale Kirana Store · Nepal</div>
        </div>
        <div className="text-xs">© {new Date().getFullYear()} Subha Om Enterprises. All rights reserved.</div>
      </div>
    </footer>
  );
}
