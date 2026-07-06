import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ProductForm } from "@/components/product-form";

export const Route = createFileRoute("/_authenticated/admin/products/new")({
  component: NewProduct,
});

function NewProduct() {
  const navigate = useNavigate();
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">New product</h1>
      <ProductForm onSaved={() => navigate({ to: "/admin/products" })} />
    </div>
  );
}
