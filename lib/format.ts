// All amounts are stored as bigint cents (§4.1). Format at the edge only.

export function fromCents(
  cents: bigint | number,
  currency: string,
  locale: string,
): string {
  const value = Number(cents) / 100;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).format(value);
}

export function toCents(input: string | number): bigint {
  if (typeof input === "number") return BigInt(Math.round(input * 100));
  const cleaned = input.replace(/[^\d.-]/g, "");
  if (!cleaned) return 0n;
  const [intPart, fracPartRaw = ""] = cleaned.split(".");
  const fracPart = (fracPartRaw + "00").slice(0, 2);
  const negative = intPart.startsWith("-");
  const intAbs = intPart.replace(/^-/, "") || "0";
  const total = BigInt(intAbs) * 100n + BigInt(fracPart);
  return negative ? -total : total;
}

export function formatPercent(
  ratio: number,
  locale: string,
  digits = 0,
): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(ratio);
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}
