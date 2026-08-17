/**
 * The pricing engine, client-side.
 *
 * A faithful port of the server formula so demo prices are the real thing
 * rather than invented numbers:
 *
 *   metal value   = net weight × rate per gram (by purity)
 *   making charge = fixed | per gram | % of metal value
 *   gross         = metal + making + stone + hallmark + other
 *   discount      = % of total | flat amount | % of making charges
 *   taxable       = gross − discount
 *   tax           = taxable × GST%
 *   total         = taxable + tax, rounded to the rupee
 */

export interface Priceable {
  material: string;
  purity: string;
  netWeight: number;
  makingChargeMethod?: 'fixed' | 'per_gram' | 'percentage' | string;
  makingChargeValue?: number;
  stoneCharge?: number;
  hallmarkCharge?: number;
  otherCharge?: number;
  discountEnabled?: boolean;
  discountMethod?: 'none' | 'percentage' | 'fixed' | 'making_percentage' | string;
  discountValue?: number;
  gstRate?: number;
}

export interface Rates {
  [material: string]: Record<string, number>;
}

export interface PriceBreakdown {
  ratePerGram: number;
  metalValue: number;
  makingCharge: number;
  stoneCharge: number;
  hallmarkCharge: number;
  otherCharge: number;
  gross: number;
  discount: number;
  taxable: number;
  gstRate: number;
  tax: number;
  finalPrice: number;
  /** Pre-discount total, so the card can strike through a "was" price. */
  mrp: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function ratePerGram(rates: Rates, material: string, purity: string) {
  const byMaterial = rates?.[material] ?? {};
  // An unlisted purity falls back to the highest rate on that metal, so a
  // mis-keyed product still prices as something sane instead of zero.
  return byMaterial[purity] ?? Math.max(0, ...Object.values(byMaterial).map(Number));
}

export function priceOf(item: Priceable, rates: Rates): PriceBreakdown {
  const rate = ratePerGram(rates, item.material, item.purity);
  const metalValue = round2((item.netWeight ?? 0) * rate);

  const mcValue = item.makingChargeValue ?? 0;
  const makingCharge = round2(
    item.makingChargeMethod === 'per_gram' ? (item.netWeight ?? 0) * mcValue
      : item.makingChargeMethod === 'percentage' ? metalValue * (mcValue / 100)
        : mcValue,
  );

  const stoneCharge = round2(item.stoneCharge ?? 0);
  const hallmarkCharge = round2(item.hallmarkCharge ?? 0);
  const otherCharge = round2(item.otherCharge ?? 0);

  const gross = round2(metalValue + makingCharge + stoneCharge + hallmarkCharge + otherCharge);

  let discount = 0;
  if (item.discountEnabled && item.discountMethod && item.discountMethod !== 'none') {
    const dv = item.discountValue ?? 0;
    discount = item.discountMethod === 'percentage' ? gross * (dv / 100)
      : item.discountMethod === 'making_percentage' ? makingCharge * (dv / 100)
        : dv;
  }
  // Never let a discount exceed the goods.
  discount = round2(Math.min(Math.max(discount, 0), gross));

  const taxable = round2(gross - discount);
  const gstRate = item.gstRate ?? 3;
  const tax = round2(taxable * (gstRate / 100));

  return {
    ratePerGram: rate,
    metalValue,
    makingCharge,
    stoneCharge,
    hallmarkCharge,
    otherCharge,
    gross,
    discount,
    taxable,
    gstRate,
    tax,
    finalPrice: Math.round(taxable + tax),
    mrp: Math.round(gross + gross * (gstRate / 100)),
  };
}
