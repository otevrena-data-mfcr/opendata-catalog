import { HttpClient } from '@angular/common/http';
import { Component, Input, OnChanges } from '@angular/core';
import { FormatGroup, formatTags } from 'app/lib/formats';
import { Distribution, DistributionLicence, DistributionService } from 'app/schema';
import { CatalogService } from 'app/services/catalog.service';
import { ConfigService } from 'app/services/config.service';
import prettyBytes from 'pretty-bytes';
import { firstValueFrom } from 'rxjs';

/** One row of "Metadata distribuce"; an empty value shows "neuvedeno" (design) */
export interface MetadataRow {
  label: string;
  value?: string | null;
  /** The value is a link (external URL) */
  href?: string | null;
  /** The value is a link inside the catalog (router commands) */
  link?: any[];
}

/** A term of use (podmínky užití): ok = the green check, else a warning with a link */
interface LicenseTerm {
  ok: boolean;
  text: string;
  /** "Co to znamená" link for ok terms, "Otevřít licenci" / "Více informací" for the others */
  href: string;
  linkText?: string;
}

const PU = "https://data.gov.cz/podmínky-užití/";

/** MIME types we can show a preview of, if the server sends a part of the file (Range) */
const PREVIEW_TYPES = ["text/csv", "application/json", "application/xml"];

/**
 * Card of one data file (distribution) of a dataset, after the design (proposal/design/navrh/
 * Detail.dc.html, variant "velikost vedle formátu"): the format as a large tag, size and last
 * change (from the file's HTTP headers), the button "Stáhnout", the terms of use one below the
 * other and the collapsible "Metadata distribuce". A data service (API) has no format and no
 * file: the card shows its name and links to the service.
 */
@Component({
  selector: 'app-distribution-file',
  templateUrl: './distribution-file.component.html',
  styleUrls: ['./distribution-file.component.scss'],
  standalone: false
})
export class DistributionFileComponent implements OnChanges {

  @Input({ required: true }) iri!: string;

  distribution?: Distribution;
  service?: DistributionService;
  terms: LicenseTerm[] | null = null;

  size?: string;
  lastModified?: Date;
  previewable = false;
  previewOpen = false;

  loaded = false;

  constructor(
    private catalog: CatalogService,
    private config: ConfigService,
    private http: HttpClient,
  ) { }

  ngOnChanges() {
    this.load(this.iri);
  }

  private async load(iri: string) {
    this.loaded = false;
    const [distribution, license] = await Promise.all([
      this.catalog.getDistribution(iri),
      this.catalog.getDistributionLicense(iri),
    ]);
    if (iri !== this.iri) return;

    this.distribution = distribution;
    this.terms = this.licenseTerms(license);
    this.service = distribution.accessService ? await this.catalog.getDistributionService(distribution.accessService) : undefined;
    this.loaded = true;

    const url = this.url;
    if (!this.service && url) this.loadHeaders(url);
  }

  get url() {
    return this.distribution?.downloadUrl || this.distribution?.accessUrl;
  }

  /** Large tag: the format code (CSV, XLSX…), "API" for a data service */
  get tag(): { label: string, group: FormatGroup } {
    if (this.service) return { label: "API", group: "machine" };
    const tag = formatTags(this.distribution?.formatCode ? [this.distribution.formatCode] : [])[0];
    return tag ?? { label: "?", group: "doc" };
  }

  /** Full name of the format for screen readers and the "Stáhnout" button: "Excel XLSX" */
  get heading() {
    if (this.service) return this.service.title || "Datová služba";
    return this.distribution?.format || "Formát neuveden";
  }

  /** Size and last change from the HTTP headers of the file (with the CORS gateway if set) */
  private async loadHeaders(url: string) {
    if (this.config.config.corsGateway) url = this.config.config.corsGateway + url.replace("//", "/");
    try {
      const response = await firstValueFrom(this.http.head(url, {
        observe: "response",
        headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' },
      }));
      const length = Number(response.headers.get("content-length"));
      const modified = response.headers.get("last-modified");
      const type = response.headers.get("content-type")?.split(";")[0].trim();
      this.size = length ? prettyBytes(length, { locale: "cs" }) : undefined;
      this.lastModified = this.parseHttpDate(modified);
      this.previewable = response.headers.get("accept-ranges") === "bytes" && !!type && PREVIEW_TYPES.includes(type);
    }
    catch {
      // No headers (no CORS, server down): "velikost neuvedena"
    }
  }

  /**
   * HTTP date; the gateway sends the old RFC 850 form "Saturday, 28-Nov-2026 09:53:01 GMT",
   * which not every browser parses: "28-Nov-2026" -> "28 Nov 2026"
   */
  private parseHttpDate(value: string | null): Date | undefined {
    if (!value) return undefined;
    const date = new Date(value.replace(/(\d{1,2})-([A-Za-z]{3})-(\d{2,4})/, "$1 $2 $3"));
    return isNaN(date.getTime()) ? undefined : date;
  }

  /** Terms of use in the original wording (design: one below the other, green check = ok) */
  private licenseTerms(license: DistributionLicence): LicenseTerm[] | null {
    const terms: LicenseTerm[] = [];
    const add = (value: string | undefined, okValue: string, okText: string, other: (value: string) => Omit<LicenseTerm, "ok">) => {
      if (!value) return;
      if (value === PU + okValue) terms.push({ ok: true, text: okText, href: value });
      else terms.push({ ok: false, ...other(value) });
    };

    add(license["autorské-dílo"], "neobsahuje-autorská-díla/", "Neobsahuje autorská díla.",
      value => value === PU + "obsahuje-více-autorských-děl/"
        ? { text: "Obsahuje více autorských děl.", href: value, linkText: "Více informací" }
        : { text: "Obsahuje autorské dílo.", href: value, linkText: "Otevřít licenci" });
    add(license["databáze-jako-autorské-dílo"], "není-autorskoprávně-chráněnou-databází/", "Není autorskoprávně chráněnou databází.",
      value => ({ text: "Je autorskoprávně chráněnou databází.", href: value, linkText: "Otevřít licenci" }));
    add(license["databáze-chráněná-zvláštními-právy"], "není-chráněna-zvláštním-právem-pořizovatele-databáze/", "Není chráněn zvláštním právem pořizovatele databáze.",
      value => ({ text: "Je chráněn zvláštním právem pořizovatele databáze.", href: value, linkText: "Otevřít licenci" }));
    add(license["osobní-údaje"], "neobsahuje-osobní-údaje/", "Neobsahuje osobní údaje.",
      value => value === PU + "obsahuje-osobní-údaje/"
        ? { text: "Obsahuje osobní údaje.", href: value, linkText: "Více informací" }
        : { text: "Může obsahovat osobní údaje.", href: value, linkText: "Více informací" });

    return terms.length ? terms : null;
  }

  /** "Metadata distribuce" (design: Detail.dc.html), empty values as "neuvedeno" */
  get metadata(): MetadataRow[] {
    const d = this.distribution;
    if (!d) return [];
    if (this.service) {
      return [
        { label: "IRI", value: d.iri },
        { label: "Název služby", value: this.service.title },
        { label: "Přístupový bod", value: this.service.endpointURL, href: this.service.endpointURL },
        { label: "Popis služby", value: this.service.endpointDescription, href: this.service.endpointDescription },
        { label: "Přístupové URL", value: d.accessUrl, href: d.accessUrl },
        { label: "Specifikace", value: d.conformsTo, href: d.conformsTo },
      ];
    }
    return [
      { label: "IRI", value: d.iri },
      ...(d.title ? [{ label: "Název", value: d.title }] : []),
      { label: "Přístupové URL", value: d.accessUrl, href: d.accessUrl },
      { label: "URL pro stažení", value: d.downloadUrl, href: d.downloadUrl },
      { label: "Formát", value: d.format, link: d.formatIri ? ["/datasets", { format: d.formatIri }] : undefined },
      { label: "MIME typ", value: d.mediaType },
      { label: "Typ komprese", value: d.compressFormat },
      { label: "Typ balíčku", value: d.packageFormat },
      ...(d.conformsTo ? [{ label: "Specifikace", value: d.conformsTo, href: d.conformsTo }] : []),
    ];
  }

  previewToggle(event: Event) {
    this.previewOpen = (event.target as HTMLDetailsElement).open;
  }
}
