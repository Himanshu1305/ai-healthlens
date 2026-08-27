/**
 * lib/countries.ts — a curated ISO-3166 country list for the registration /
 * settings country select. The stored value is always the ISO alpha-2 code.
 * The detected `cf-ipcountry` default is always overridable.
 */
export interface Country {
  code: string;
  name: string;
}

export const COUNTRIES: Country[] = [
  { code: "IN", name: "India" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "SG", name: "Singapore" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "QA", name: "Qatar" },
  { code: "KW", name: "Kuwait" },
  { code: "OM", name: "Oman" },
  { code: "BH", name: "Bahrain" },
  { code: "NZ", name: "New Zealand" },
  { code: "IE", name: "Ireland" },
  { code: "ZA", name: "South Africa" },
  { code: "NG", name: "Nigeria" },
  { code: "KE", name: "Kenya" },
  { code: "BD", name: "Bangladesh" },
  { code: "PK", name: "Pakistan" },
  { code: "LK", name: "Sri Lanka" },
  { code: "NP", name: "Nepal" },
  { code: "MY", name: "Malaysia" },
  { code: "ID", name: "Indonesia" },
  { code: "PH", name: "Philippines" },
  { code: "TH", name: "Thailand" },
  { code: "VN", name: "Vietnam" },
  { code: "JP", name: "Japan" },
  { code: "KR", name: "South Korea" },
  { code: "CN", name: "China" },
  { code: "HK", name: "Hong Kong" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "NL", name: "Netherlands" },
  { code: "SE", name: "Sweden" },
  { code: "CH", name: "Switzerland" },
  { code: "BE", name: "Belgium" },
  { code: "PT", name: "Portugal" },
  { code: "PL", name: "Poland" },
  { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" },
  { code: "AR", name: "Argentina" },
  { code: "EG", name: "Egypt" },
  { code: "TR", name: "Turkey" },
];

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function isKnownCountry(code: string | null | undefined): boolean {
  return !!code && BY_CODE.has(code);
}

/**
 * The option list to render, guaranteeing `selected` is always present (a
 * detected country not in the curated list is appended by its code) so the
 * select can always reflect the real value.
 */
export function countryOptions(selected: string | null | undefined): Country[] {
  if (selected && !BY_CODE.has(selected)) {
    return [...COUNTRIES, { code: selected, name: selected }];
  }
  return COUNTRIES;
}

/** The ISO code to preselect: the detected country if we know it, else "". */
export function defaultCountry(detected: string | null | undefined): string {
  return detected ?? "";
}
