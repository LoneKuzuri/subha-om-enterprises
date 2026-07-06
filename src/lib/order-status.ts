export type OrderStatus =
  | "pending_confirmation"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending_confirmation",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export function statusLabel(s: string): string {
  const map: Record<string, string> = {
    pending_confirmation: "Pending Confirmation",
    confirmed: "Confirmed",
    preparing: "Preparing",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };
  return map[s] ?? s;
}

export function statusColor(s: string): string {
  const map: Record<string, string> = {
    pending_confirmation: "bg-warning/20 text-warning-foreground border border-warning/30",
    confirmed: "bg-primary/15 text-primary border border-primary/30",
    preparing: "bg-chart-4/15 text-chart-4 border border-chart-4/30",
    out_for_delivery: "bg-accent/20 text-accent-foreground border border-accent/30",
    delivered: "bg-success/15 text-success border border-success/30",
    cancelled: "bg-destructive/15 text-destructive border border-destructive/30",
  };
  return map[s] ?? "bg-muted";
}
