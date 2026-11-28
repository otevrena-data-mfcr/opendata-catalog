/**
 * Data format tags (CSV, JSON, PDF…), after the tokens README "Štítky formátů dat" and the portal
 * (opendata-portal/assets/scripts/site-search.js). The color only supplements the text.
 * Order on a card: tables > machine-readable > documents.
 */

export type FormatGroup = "table" | "machine" | "doc";

/** Format codes from the EU file-type IRIs; others (e.g. "unknown") get no tag */
const GROUPS: { [code: string]: FormatGroup } = {
  CSV: "table", XLSX: "table", XLS: "table",
  JSON: "machine", XML: "machine", RDF: "machine", JSON_LD: "machine",
  HTML: "doc", PDF: "doc", DOCX: "doc", BIN: "doc",
};

const ORDER: Record<FormatGroup, number> = { table: 0, machine: 1, doc: 2 };

export interface FormatTag {
  label: string;
  group: FormatGroup;
}

/** Tags for format codes, in the order of the groups (and alphabetically within a group) */
export function formatTags(codes: string[]): FormatTag[] {
  return codes
    .filter(code => GROUPS[code])
    .sort((a, b) => ORDER[GROUPS[a]] - ORDER[GROUPS[b]] || a.localeCompare(b))
    .map(code => ({ label: code === "JSON_LD" ? "JSON-LD" : code, group: GROUPS[code] }));
}
