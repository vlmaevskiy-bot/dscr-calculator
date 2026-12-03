const cad = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const cadWhole = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});

const grouped = new Intl.NumberFormat("en-CA", {
  maximumFractionDigits: 2,
});

export function formatCad(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return cad.format(value);
}

export function formatCadWhole(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return cadWhole.format(value);
}

export function formatGrouped(value: number): string {
  if (!Number.isFinite(value)) return "";
  return grouped.format(value);
}

export function formatEditable(value: number): string {
  if (!Number.isFinite(value)) return "";
  return String(Math.round(value * 10000) / 10000);
}

export function formatDscr(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toFixed(2);
}

export function formatRate(percent: number): string {
  if (!Number.isFinite(percent)) return "—";
  const rounded = Math.round(percent * 1000) / 1000;
  return `${rounded.toLocaleString("en-CA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  })}%`;
}

export function parseNumber(text: string): number {
  const cleaned = text.replace(/,/g, "").trim();
  if (cleaned === "" || cleaned === "." || cleaned === "-" || cleaned === "-.") return 0;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : 0;
}

export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "property";
}
