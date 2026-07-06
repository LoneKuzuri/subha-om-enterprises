export type WAOrderPayload = {
  order_no: string;
  name: string;
  phone: string;
  address: string;
  email?: string;
  notes?: string;
  items: { name: string; qty: number; price: number; unit: string }[];
  subtotal: number;
  vat: number;
  discount: number;
  grand: number;
  business?: string;
};

function fmt(n: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
}

export function buildWhatsAppMessage(p: WAOrderPayload): string {
  const lines: string[] = [];
  lines.push(`*New Order — ${p.business ?? "Subha Om Enterprises"}*`);
  lines.push(`Order: *${p.order_no}*`);
  lines.push("");
  lines.push(`*Customer:* ${p.name}`);
  lines.push(`*Phone:* ${p.phone}`);
  lines.push(`*Address:* ${p.address}`);
  if (p.email) lines.push(`*Email:* ${p.email}`);
  lines.push("");
  lines.push("*Items:*");
  p.items.forEach((i, idx) => {
    lines.push(`${idx + 1}. ${i.name} — ${i.qty} × NPR ${fmt(i.price)} = NPR ${fmt(i.qty * i.price)}`);
  });
  lines.push("");
  lines.push(`Subtotal: NPR ${fmt(p.subtotal)}`);
  lines.push(`VAT: NPR ${fmt(p.vat)}`);
  if (p.discount > 0) lines.push(`Discount: NPR ${fmt(p.discount)}`);
  lines.push(`*Grand Total: NPR ${fmt(p.grand)}*`);
  if (p.notes) {
    lines.push("");
    lines.push(`*Notes:* ${p.notes}`);
  }
  lines.push("");
  lines.push("Please confirm this order. Thank you!");
  return lines.join("\n");
}

export function buildWhatsAppLink(whatsappNumber: string, p: WAOrderPayload): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  const text = encodeURIComponent(buildWhatsAppMessage(p));
  return `https://wa.me/${digits}?text=${text}`;
}
