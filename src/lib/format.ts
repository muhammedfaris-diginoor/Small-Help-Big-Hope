const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPreciseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINRFromRupees(rupees: number): string {
  const safe = Number.isFinite(rupees) ? rupees : 0;
  if (Math.abs(safe % 1) < 0.001) {
    return inrWholeFormatter.format(Math.round(safe));
  }
  return inrPreciseFormatter.format(safe);
}

export function formatINR(paise: number): string {
  const safePaise = Number.isFinite(paise) ? paise : 0;
  return formatINRFromRupees(safePaise / 100);
}

export function calculateProgressPercent(
  collectedPaise: number,
  targetPaise: number
): number {
  if (!Number.isFinite(targetPaise) || targetPaise <= 0) return 0;
  if (!Number.isFinite(collectedPaise) || collectedPaise <= 0) return 0;
  const raw = (collectedPaise / targetPaise) * 100;
  return Math.min(100, Math.max(0, Math.round(raw * 10) / 10));
}

export function formatDisplayDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDisplayDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
