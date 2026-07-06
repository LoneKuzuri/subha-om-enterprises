
# Subha Om Enterprises — Wholesale Kirana Platform

Full B2B wholesale ordering app on TanStack Start + Lovable Cloud (Supabase). Currency NPR, VAT-aware. Every order stored in DB + auto-opens WhatsApp to **+9779869457208** for confirmation. Admin seeded to **pandeysuneel208@gmail.com**.

## Design

- Palette: primary `#0F766E` (teal), accent `#F59E0B` (amber), neutral slate. Light + dark mode via `.dark` class toggle.
- Typography: Inter (via `@fontsource/inter`).
- Style: Stripe/Linear-inspired — generous spacing, rounded-xl, soft shadows, subtle motion, skeleton loaders, empty states, sonner toasts.
- Responsive: mobile-first, sticky bottom cart bar on mobile.

## Routes (TanStack Start file routes)

Public:
- `/` — landing + featured products
- `/products` — catalog with search, category, brand filters
- `/products/$sku` — product detail
- `/auth` — login / register / forgot / reset password (tabs), email verification, show-password toggle

Customer (`_authenticated/`):
- `/cart`
- `/checkout` — form → creates order → opens `wa.me/9779869457208?text=...`
- `/order-success/$id` — "submitted, confirm on WhatsApp" + resend WA link
- `/orders` — list + status
- `/orders/$id` — detail + status timeline + reopen WA link
- `/profile` — edit info, change password

Admin (`_authenticated/admin/`, gated by `has_role(admin)`):
- `/admin` — dashboard (today's orders, pending, monthly sales, revenue, low-stock, recent orders, Recharts sales chart)
- `/admin/orders`, `/admin/orders/$id` — filter/search, status update, printable invoice, PDF via jsPDF
- `/admin/products`, `/admin/products/new`, `/admin/products/$id` — CRUD + image upload to Supabase Storage
- `/admin/categories`, `/admin/brands` — CRUD
- `/admin/customers`, `/admin/customers/$id` — view, disable, purchase history
- `/admin/inventory` — stock adjustments + history
- `/admin/reports` — sales/orders/inventory/customers/products; export PDF, Excel (SheetJS), CSV
- `/admin/settings` — business info, WhatsApp number, VAT %, logo, invoice footer

## Database (Supabase migrations)

Tables (all with `GRANT`s + RLS):
- `profiles` (id → auth.users, name, phone, address, email, disabled, created_at)
- `app_role` enum (`admin`,`customer`) + `user_roles` + `has_role()` SECURITY DEFINER
- `categories` (id, name, slug, parent_id)
- `brands` (id, name, slug)
- `products` (id, sku, barcode, name, description, category_id, brand_id, unit, wholesale_price, retail_price, stock, min_order_qty, package_size, image_url, featured, active)
- `orders` (id, order_no, customer_id, name, phone, address, email, notes, subtotal, vat_amount, discount, grand_total, status enum, created_at)
- `order_items` (id, order_id, product_id, name_snapshot, price, qty, line_total)
- `inventory_movements` (id, product_id, delta, reason, admin_id, created_at)
- `settings` (singleton row: business info, whatsapp_number default `+9779869457208`, vat_percent, logo_url, invoice_footer)
- `notifications`, `activity_logs`

RLS:
- Customers read own profile/orders; insert own orders/items.
- `products`, `categories`, `brands`, `settings` (safe cols): public `TO anon` SELECT.
- Admin (`has_role(auth.uid(),'admin')`) full access on all admin tables.

Trigger: on new `auth.users` → insert `profiles` + assign `customer` role; if email = `pandeysuneel208@gmail.com` also assign `admin`.

Seed migration: categories (Grains, Oils, Spices, Beverages, Snacks, Toiletries, Cleaning, Dairy), brands (local Nepali + common), ~40 realistic products (Basmati Rice 25kg, Mustard Oil 5L, Wai Wai carton, Tata Salt, Nun tea, Lux soap, Surf Excel, Dal, Atta, etc.) with Unsplash image URLs, NPR prices, stock, MOQ, package size.

## WhatsApp Flow

Server fn `createOrder` (auth-gated): validates cart with Zod, decrements stock atomically in a Postgres function, inserts order + items, returns order id + no. Client then:

```ts
const msg = `*New Order ${order.order_no}*\nCustomer: ${name}\nPhone: ${phone}\nAddress: ${address}\n\nItems:\n${items.map(i=>`• ${i.name} × ${i.qty} @ NPR ${i.price} = NPR ${i.line_total}`).join('\n')}\n\nSubtotal: NPR ${subtotal}\nVAT: NPR ${vat}\nDiscount: NPR ${discount}\n*Total: NPR ${grand}*\n\nNotes: ${notes||'-'}`;
window.open(`https://wa.me/${waNumber.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`,'_blank');
navigate({ to:'/order-success/$id', params:{ id: order.id }});
```

WhatsApp number read from `settings` (editable in admin).

## State / Data

- TanStack Query for all reads (loader `ensureQueryData` + `useSuspenseQuery`).
- Cart in `localStorage` + Zustand-lite context (no extra dep — React context + reducer).
- React Hook Form + Zod for every form.
- Server fns via `createServerFn` + `requireSupabaseAuth`; admin fns re-check `has_role`.

## Packages to add

`@fontsource/inter`, `zod`, `react-hook-form`, `@hookform/resolvers`, `recharts`, `jspdf`, `jspdf-autotable`, `xlsx`, `date-fns`.

## Build order (single pass)

1. Enable Lovable Cloud; write schema + seed migrations; configure Google/email auth (email only per spec).
2. Design tokens in `src/styles.css` (teal/amber, dark mode), Inter font, root head metadata.
3. Auth pages + `_authenticated` layout (integration-managed) + admin gate.
4. Public catalog, product detail, header/nav, cart.
5. Checkout + WhatsApp handoff + order success.
6. Customer orders + profile.
7. Admin: dashboard, products, categories, brands, customers, orders (with invoice PDF), inventory, reports (exports), settings.
8. Toasts, skeletons, empty states, dark-mode toggle, responsive polish.

## Out of scope for v1

Online payment (WhatsApp confirms manually), realtime order updates (polling on refresh), multi-language, SMS/email notifications beyond Supabase auth mails.
