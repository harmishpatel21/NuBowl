// Delivery area: Brampton, Etobicoke, North York, Scarborough and Vaughan,
// matched by the first 3 characters of the postal code (the FSA).
// FSA boundaries only roughly follow city/district lines, so a few edge streets
// may fall on the wrong side. Rural "L0x" codes (e.g. Kleinburg L0J) are left out
// because they also cover areas outside these cities.
// Keep this list in sync with place_order() in supabase/schema.sql
// (shared/schema-sync.test.ts checks it).

export interface DeliveryArea {
  name: string;
  fsas: readonly string[];
}

export const DELIVERY_AREAS: readonly DeliveryArea[] = [
  { name: "Brampton", fsas: "L6P L6R L6S L6T L6V L6W L6X L6Y L6Z L7A".split(" ") },
  { name: "Etobicoke", fsas: "M8V M8W M8X M8Y M8Z M9A M9B M9C M9P M9R M9V M9W".split(" ") },
  {
    name: "North York",
    fsas: "M2H M2J M2K M2L M2M M2N M2P M2R M3A M3B M3C M3H M3J M3K M3L M3M M3N M4A M5M M6A M6B M6L M9L M9M".split(" "),
  },
  {
    name: "Scarborough",
    fsas: "M1B M1C M1E M1G M1H M1J M1K M1L M1M M1N M1P M1R M1S M1T M1V M1W M1X".split(" "),
  },
  { name: "Vaughan", fsas: "L4H L4J L4K L4L L6A".split(" ") },
];

export const DELIVERY_AREA_NAMES: readonly string[] = DELIVERY_AREAS.map((a) => a.name);

export const DELIVERY_FSAS: ReadonlySet<string> = new Set(DELIVERY_AREAS.flatMap((a) => a.fsas));

/** "Brampton, Etobicoke, North York, Scarborough and Vaughan" */
export const DELIVERY_AREA_LIST = `${DELIVERY_AREA_NAMES.slice(0, -1).join(", ")} and ${DELIVERY_AREA_NAMES.at(-1)}`;

/** An in-area postal code to show as an example (Scarborough Town Centre). */
export const POSTAL_CODE_EXAMPLE = "M1P 4N7";

export const POSTAL_CODE_RE = /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/;

export function normalizePostalCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, " ");
}

/** True if a (valid) Canadian postal code is inside one of our delivery areas. */
export function isInDeliveryArea(postalCode: string): boolean {
  return DELIVERY_FSAS.has(normalizePostalCode(postalCode).slice(0, 3));
}

export const OUTSIDE_AREA_MESSAGE = `Sorry, we only deliver to ${DELIVERY_AREA_LIST} right now.`;

/** "m1p4n7" / " M1P  4N7 " -> "M1P 4N7". Expects a code that already passes POSTAL_CODE_RE once upper-cased. */
export function formatPostalCode(code: string): string {
  const compact = code.replace(/\s+/g, "").toUpperCase();
  return `${compact.slice(0, 3)} ${compact.slice(3)}`;
}
