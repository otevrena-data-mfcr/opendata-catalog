/**
 * Full-text search in SPARQL without a full-text index: every word of the query has to be in the
 * title or the description. Works like the portal's site-wide search
 * (opendata-portal/assets/scripts/site-search.js), plus diacritics don't matter:
 *
 *   "Rozpočet daní"  -> words "rozpocet", "dani" (lowercase, without diacritics)
 *                    -> stems "rozpoc", "dani" (longer words lose 2 letters: Czech endings,
 *                       so "rozpočet" also finds "rozpočtu")
 *                    -> regex "r[oó]zp[oó][cč]", "d[aá][nň][ií]" (each letter with its
 *                       accented variants, so "rozpocet" finds "rozpočet" and the other way)
 *
 * The endpoint matches case-insensitively (REGEX flag "i", incl. Č/č), so lowercase is enough.
 */

/** Letters and their variants with diacritics in Czech (and Slovak ä, ľ, ĺ, ô, ŕ) */
const VARIANTS: { [letter: string]: string } = {
  a: "aáä",
  c: "cč",
  d: "dď",
  e: "eéě",
  i: "ií",
  l: "lľĺ",
  n: "nň",
  o: "oóô",
  r: "rřŕ",
  s: "sš",
  t: "tť",
  u: "uúů",
  y: "yý",
  z: "zž",
};

/** Lowercase without diacritics: "Rozpočet" -> "rozpocet" */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Search words of a query, as stems: lowercase, without diacritics, words of 5+ letters without
 * the last two letters (at least 4 are kept). Words shorter than 2 letters are dropped.
 */
export function searchStems(query: string): string[] {
  return fold(query)
    .split(/[^a-z0-9]+/)
    .filter(word => word.length >= 2)
    .map(word => word.length > 4 ? word.slice(0, Math.max(4, word.length - 2)) : word);
}

/**
 * Regex for one stem, matching it with or without diacritics: "rozpoc" -> "r[oó]zp[oó][cč]".
 * Stems contain only a-z and 0-9 (searchStems), so nothing has to be escaped.
 */
export function stemPattern(stem: string): string {
  return stem.split("").map(char => VARIANTS[char] ? `[${VARIANTS[char]}]` : char).join("");
}

/** SPARQL condition: every stem is in one of the variables (e.g. ?title, ?description) */
export function searchCondition(stems: string[], variables: string[]): string {
  return stems
    .map(stem => "(" + variables.map(v => `REGEX(COALESCE(${v}, ""), "${stemPattern(stem)}", "i")`).join(" || ") + ")")
    .join(" && ");
}
