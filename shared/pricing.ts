// Single source of truth for pack pricing. Used by the website (display)
// and by the order function (server-side total), so prices can't be tampered with.
import { oatsProducts, smoothieProducts } from "./products";

export type PackId = "single" | "trio" | "family";

export interface Pack {
  id: PackId;
  name: string;
  cups: number;
  priceCents: number;
  freeDelivery: boolean;
}

export const PACKS: Pack[] = [
  { id: "single", name: "Single Cup", cups: 1, priceCents: 699, freeDelivery: false },
  { id: "trio", name: "Trio Pack", cups: 3, priceCents: 1899, freeDelivery: false },
  { id: "family", name: "Family Pack", cups: 5, priceCents: 3299, freeDelivery: true },
];

/** Flat GTA delivery fee for packs without free delivery. */
export const DELIVERY_FEE_CENTS = 499;

export const PAYMENT_METHODS = {
  etransfer: "Interac e-Transfer",
  cash: "Cash on delivery",
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;

/** Where customers send Interac e-Transfers. */
export const ETRANSFER_EMAIL = "nubowl365@gmail.com";

export const FLAVOURS: string[] = [
  ...oatsProducts.map((p) => p.name),
  ...smoothieProducts.map((p) => p.name),
];

export function getPack(id: string): Pack | undefined {
  return PACKS.find((p) => p.id === id);
}

export function computeTotals(pack: Pack) {
  const deliveryCents = pack.freeDelivery ? 0 : DELIVERY_FEE_CENTS;
  return {
    subtotalCents: pack.priceCents,
    deliveryCents,
    totalCents: pack.priceCents + deliveryCents,
  };
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
