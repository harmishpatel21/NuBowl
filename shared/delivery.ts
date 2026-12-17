// Delivery area: the Greater Toronto Area (City of Toronto + Peel, York, Durham
// and Halton regions), matched by the first 3 characters of the postal code.
// Rural "L0x" codes are left out because they also cover areas outside the GTA.
// Keep this list in sync with place_order() in supabase/schema.sql.

const REGION_FSAS = {
  Peel: "L4T L4V L4W L4X L4Y L4Z L5A L5B L5C L5E L5G L5H L5J L5K L5L L5M L5N L5P L5R L5S L5T L5V L5W L6P L6R L6S L6T L6V L6W L6X L6Y L6Z L7A L7C L7E L7K",
  York: "L3P L3R L3S L3T L3X L3Y L4A L4B L4C L4E L4G L4H L4J L4K L4L L4P L4S L6A L6B L6C L6E L6G L7B L9N",
  Durham: "L1B L1C L1E L1G L1H L1J L1K L1L L1M L1N L1P L1R L1S L1T L1V L1W L1X L1Y L1Z L9L L9P",
  Halton: "L6H L6J L6K L6L L6M L7G L7J L7L L7M L7N L7P L7R L7S L7T L9E L9T",
};

export const GTA_FSAS: ReadonlySet<string> = new Set(Object.values(REGION_FSAS).join(" ").split(" "));

export const POSTAL_CODE_RE = /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/;

export function normalizePostalCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, " ");
}

/** True if a (valid) Canadian postal code is inside our GTA delivery area. Toronto codes all start with M. */
export function isInDeliveryArea(postalCode: string): boolean {
  const fsa = normalizePostalCode(postalCode).slice(0, 3);
  return fsa.startsWith("M") || GTA_FSAS.has(fsa);
}

export const OUTSIDE_AREA_MESSAGE =
  "Sorry, we only deliver within the Greater Toronto Area (Toronto, Peel, York, Durham and Halton) right now.";
