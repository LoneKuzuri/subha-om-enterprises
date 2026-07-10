import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nprLabel } from "@/lib/currency";
import { ORDER_STATUSES, statusColor, statusLabel } from "@/lib/order-status";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const Route = createFileRoute("/_authenticated/admin/orders/$id")({
  component: AdminOrderDetail,
});

function AdminOrderDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["admin-order", id],
    queryFn: async () => {
      const { data: order } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
      const { data: items } = await supabase.from("order_items").select("*").eq("order_id", id);
      const { data: settings } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
      return { order, items: items ?? [], settings };
    },
  });

  const order = data?.order;
  const items = data?.items ?? [];
  const settings = data?.settings;

  async function updateStatus(newStatus: string) {
    if (!order) return;
    const { error } = await supabase.from("orders").update({ status: newStatus as never }).eq("id", order.id);
    if (error) return toast.error(error.message);
    toast.success("Status updated");
    qc.invalidateQueries({ queryKey: ["admin-order", id] });
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  }

  function downloadPdf() {
    if (!order || !settings) return;
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text(settings.business_name, 14, 18);
    doc.setFontSize(10); doc.text(settings.business_address ?? "", 14, 25);
    if (settings.phone) doc.text(`Phone: ${settings.phone}`, 14, 30);
    doc.setFontSize(14); doc.text(`Invoice — ${order.order_no}`, 14, 42);
    doc.setFontSize(10);
    doc.text(`Date: ${new Date(order.created_at).toLocaleString()}`, 14, 48);
    doc.text(`Customer: ${order.name}`, 14, 55);
    doc.text(`Phone: ${order.phone}`, 14, 60);
    doc.text(`Address: ${order.address}`, 14, 65);

    autoTable(doc, {
      startY: 75,
      head: [["Item", "SKU", "Qty", "Price", "Total"]],
      body: items.map((i) => [i.name_snapshot, i.sku_snapshot ?? "", i.qty, `NPR ${Number(i.price).toFixed(2)}`, `NPR ${Number(i.line_total).toFixed(2)}`]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [15, 118, 110] },
    });
    const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
    doc.text(`Subtotal: NPR ${Number(order.subtotal).toFixed(2)}`, 140, y);
    doc.text(`VAT: NPR ${Number(order.vat_amount).toFixed(2)}`, 140, y + 6);
    if (Number(order.discount) > 0) doc.text(`Discount: NPR ${Number(order.discount).toFixed(2)}`, 140, y + 12);
    doc.setFontSize(12); doc.text(`Total: NPR ${Number(order.grand_total).toFixed(2)}`, 140, y + 20);
    doc.setFontSize(9); doc.text(settings.invoice_footer ?? "", 14, 280);
    doc.save(`${order.order_no}.pdf`);
  }

  if (!order) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <Link to="/admin/orders" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="size-4" /> Back
          </Link>
          <h1 className="text-2xl font-bold mt-1 truncate">{order.order_no}</h1>
          <div className="text-sm text-muted-foreground">{new Date(order.created_at).toLocaleString()}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={statusColor(order.status)}>{statusLabel(order.status)}</Badge>
          <Select value={order.status} onValueChange={updateStatus}>
            <SelectTrigger className="w-full sm:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{statusLabel(s)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="size-4 mr-1" /> Print</Button>
          <Button size="sm" onClick={downloadPdf}><Download className="size-4 mr-1" /> PDF</Button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="font-semibold mb-2">Customer</div>
          <div className="text-sm space-y-1 break-words">
            <div>{order.name}</div>
            <div className="text-muted-foreground">{order.phone}</div>
            <div className="text-muted-foreground">{order.address}</div>
            {order.email && <div className="text-muted-foreground">{order.email}</div>}
            {order.notes && <div className="pt-2 italic text-muted-foreground">"{order.notes}"</div>}
          </div>
        </Card>
        <Card className="p-5">
          <div className="font-semibold mb-2">Amounts</div>
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{nprLabel(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">VAT</span><span>{nprLabel(order.vat_amount)}</span></div>
            {Number(order.discount) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{nprLabel(order.discount)}</span></div>}
            <div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total</span><span>{nprLabel(order.grand_total)}</span></div>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="px-5 py-3 font-semibold border-b">Items</div>
        <div className="divide-y">
          {items.map((i) => (
            <div key={i.id} className="px-4 sm:px-5 py-3 grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-12 items-center text-sm gap-2">
              <div className="sm:col-span-6 min-w-0"><div className="font-medium truncate">{i.name_snapshot}</div><div className="text-xs text-muted-foreground truncate">{i.sku_snapshot}</div></div>
              <div className="sm:col-span-2 text-right sm:text-center font-semibold sm:font-normal">× {i.qty}</div>
              <div className="hidden sm:block sm:col-span-2 text-right">{nprLabel(i.price)}</div>
              <div className="col-span-2 sm:col-span-2 text-right font-semibold">{nprLabel(i.line_total)}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
