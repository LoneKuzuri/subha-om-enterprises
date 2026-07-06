import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { nprLabel } from "@/lib/currency";
import { Download } from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const Route = createFileRoute("/_authenticated/admin/reports")({
  component: Reports,
});

function Reports() {
  const { data } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => {
      const [orders, products, customers] = await Promise.all([
        supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(500),
        supabase.from("products").select("sku,name,stock,wholesale_price"),
        supabase.from("profiles").select("email,full_name,phone,created_at"),
      ]);
      return { orders: orders.data ?? [], products: products.data ?? [], customers: customers.data ?? [] };
    },
  });

  const orders = data?.orders ?? [];
  const totalRev = orders.reduce((a, o) => a + Number(o.grand_total), 0);
  const stockValue = (data?.products ?? []).reduce((a, p) => a + Number(p.wholesale_price) * p.stock, 0);

  function exportCSV(rows: Record<string, unknown>[], name: string) {
    if (rows.length === 0) return;
    const keys = Object.keys(rows[0]);
    const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? "")).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${name}.csv`; a.click();
  }
  function exportXLSX(rows: Record<string, unknown>[], name: string) {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 30));
    XLSX.writeFile(wb, `${name}.xlsx`);
  }
  function exportPDF(rows: Record<string, unknown>[], name: string) {
    if (rows.length === 0) return;
    const doc = new jsPDF();
    doc.text(name, 14, 15);
    const keys = Object.keys(rows[0]);
    autoTable(doc, { startY: 22, head: [keys], body: rows.map((r) => keys.map((k) => String(r[k] ?? ""))), styles: { fontSize: 8 } });
    doc.save(`${name}.pdf`);
  }

  const reports = [
    { name: "sales-report", label: "Sales / Orders report", rows: orders.map((o) => ({ order_no: o.order_no, customer: o.name, phone: o.phone, status: o.status, subtotal: o.subtotal, vat: o.vat_amount, total: o.grand_total, date: o.created_at })) },
    { name: "inventory-report", label: "Inventory report", rows: (data?.products ?? []).map((p) => ({ sku: p.sku, name: p.name, stock: p.stock, wholesale_price: p.wholesale_price })) },
    { name: "customer-report", label: "Customer report", rows: (data?.customers ?? []).map((c) => ({ name: c.full_name, email: c.email, phone: c.phone, joined: c.created_at })) },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports</h1>
      <div className="grid sm:grid-cols-3 gap-3">
        <Card className="p-4"><div className="text-xs text-muted-foreground">Total orders (last 500)</div><div className="text-2xl font-bold">{orders.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Total revenue</div><div className="text-2xl font-bold">{nprLabel(totalRev)}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Stock value</div><div className="text-2xl font-bold">{nprLabel(stockValue)}</div></Card>
      </div>

      <div className="space-y-3">
        {reports.map((r) => (
          <Card key={r.name} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold">{r.label}</div>
              <div className="text-xs text-muted-foreground">{r.rows.length} rows</div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => exportCSV(r.rows, r.name)}><Download className="size-4 mr-1" /> CSV</Button>
              <Button variant="outline" size="sm" onClick={() => exportXLSX(r.rows, r.name)}><Download className="size-4 mr-1" /> Excel</Button>
              <Button variant="outline" size="sm" onClick={() => exportPDF(r.rows, r.name)}><Download className="size-4 mr-1" /> PDF</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
