export function formatNPR(n: number | string | null | undefined): string {
  const num = Number(n ?? 0);
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
}

export function nprLabel(n: number | string | null | undefined) {
  return `NPR ${formatNPR(n)}`;
}
