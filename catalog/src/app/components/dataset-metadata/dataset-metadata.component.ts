import { DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Dataset } from 'app/schema';

/** One row of "Metadata datové sady"; no value = "neuvedeno" (design: a signal of data quality) */
interface Row {
  label: string;
  text?: string | null;
  /** External link */
  href?: string | null;
  /** Links inside the catalog: keywords as tags, themes, publisher */
  links?: { text: string, link: any[] }[];
  tags?: boolean;
  /** Shows the button "Kopírovat" */
  copy?: boolean;
}

const DURATION = /^P(\d+)([DMY])$/;
/** 1 / 2–4 / 5+ (and 0) of each unit */
const DURATION_NAMES: { [unit: string]: [string, string, string] } = {
  D: ["den", "dny", "dní"],
  M: ["měsíc", "měsíce", "měsíců"],
  Y: ["rok", "roky", "let"],
};
const EMAIL = /[a-zA-Z0-9_\-.]+@[a-zA-Z0-9_\-.]*[a-zA-Z0-9]/;

/**
 * Name of a territory (dct:spatial) instead of its IRI. All datasets have the whole Czech Republic
 * (RÚIAN "stát" 1, checked 28. 12. 2026); other territories keep their IRI, which leads to ČÚZK.
 */
const SPATIAL_NAMES: Record<string, string> = {
  "https://linked.cuzk.cz/resource/ruian/stat/1": "Česká republika",
};

function spatialName(iri: string) {
  return SPATIAL_NAMES[iri] ?? iri;
}

/**
 * "Metadata datové sady" in the right column (design: proposal/design/navrh/Detail.dc.html): all
 * 13 fields in the original order, empty ones in grey italics "neuvedeno", keywords as tags,
 * the IRI with a copy button.
 */
@Component({
  selector: 'app-dataset-metadata',
  templateUrl: './dataset-metadata.component.html',
  styleUrls: ['./dataset-metadata.component.scss'],
  standalone: false
})
export class DatasetMetadataComponent {

  @Input({ required: true }) set dataset(dataset: Dataset) {
    this.iri = dataset.iri;
    this.rows = this.buildRows(dataset);
  }

  iri = "";
  rows: Row[] = [];
  copied = false;

  // Numeric formats only, so the default locale (en-US) is enough
  private date = new DatePipe("en-US");

  private buildRows(d: Dataset): Row[] {
    const temporal = [d.temporalFrom, d.temporalTo].map(date => date ? this.date.transform(date, "d. M. y") : "").filter(Boolean).join(" – ");
    const contactEmail = d.contactPoint?.match(EMAIL)?.[0];
    return [
      { label: "IRI", text: d.iri, copy: true },
      { label: "Název", text: d.title },
      { label: "Poskytovatel", links: d.publisher && d.publisherIri ? [{ text: d.publisher, link: ["/datasets", { publisher: d.publisherIri }] }] : [] },
      { label: "Dokumentace", text: d.documentation, href: d.documentation },
      { label: "Kontaktní bod", text: d.contactPoint, href: contactEmail ? "mailto:" + contactEmail : null },
      { label: "Klíčová slova", tags: true, links: (d.keywords || []).map(keyword => ({ text: keyword, link: ["/datasets", { keyword }] })) },
      { label: "Témata", links: (d.themes || []).map(theme => ({ text: theme.title, link: ["/datasets", { theme: theme.iri }] })) },
      { label: "Frekvence aktualizace", text: d.accrualPeriodicity },
      { label: "Časové pokrytí", text: temporal },
      { label: "Časové rozlišení", text: this.duration(d.temporalResolution) },
      { label: "Související území", links: [], text: (d.spatial || []).map(spatialName).join(", "), href: d.spatial?.[0] },
      { label: "Specifikace", text: d.conformsTo, href: d.conformsTo },
      { label: "Klasifikace dle EuroVoc", text: d.koncept_eurovoc },
    ];
  }

  isEmpty(row: Row) {
    return row.links ? !row.links.length && !row.text : !row.text;
  }

  /** "P1M" -> "1 měsíc (P1M)", "P3M" -> "3 měsíce (P3M)" */
  private duration(value?: string) {
    if (!value) return undefined;
    const match = DURATION.exec(value);
    if (!match) return value;
    const n = Number(match[1]);
    const [one, few, many] = DURATION_NAMES[match[2]];
    return `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many} (${value})`;
  }

  async copyIri() {
    try {
      await navigator.clipboard.writeText(this.iri);
      this.copied = true;
      setTimeout(() => this.copied = false, 2000);
    }
    catch {
      // Clipboard not allowed (e.g. an insecure page): the IRI can still be selected and copied
    }
  }
}
