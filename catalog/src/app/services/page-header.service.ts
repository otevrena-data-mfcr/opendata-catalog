import { Injectable, signal } from '@angular/core';

/** One step of the breadcrumb trail below the catalog's root ("Katalog datových sad") */
export interface Crumb {
  title: string;
  /** Router commands, e.g. ["/datasets", iri]; none for the current page */
  link?: any[];
}

/** A fact about the dataset below the perex; kind says which (e.g. for an icon) */
export interface PageHeaderFact {
  kind: "frequency" | "files" | "children";
  /** E.g. "Frekvence aktualizace: měsíční", "28 podřízených datových sad" */
  text: string;
}

/**
 * The header of the current catalog page: breadcrumbs, title (H1) and perex; on a dataset's
 * page also the rest of the design's header (Detail.dc.html): "Součást: …", facts, the
 * documentation or the article of Průvodce daty.
 */
export interface PageHeader {
  title: string;
  perex: string | null;
  /** Trail below the catalog's root; empty on the dataset list */
  breadcrumbs: Crumb[];
  /** The series the dataset belongs to: "Součást: …" */
  partOf?: Required<Crumb>;
  facts?: PageHeaderFact[];
  /** Documentation of the dataset (URL): "Otevřít dokumentaci" */
  documentation?: string;
  /** The article of the portal's Průvodce daty about the data, instead of the documentation */
  guide?: { title: string, url: string };
}

export const CATALOG_TITLE = "Katalog datových sad";

/** Perex of the dataset list. Generic: the catalog is used by other organizations too. */
export const CATALOG_PEREX = "Otevřená data, která můžete volně stahovat a používat. Výsledky upřesníte filtry.";

/** Header while a page doesn't know its own yet (e.g. a dataset is loading) */
export const DEFAULT_HEADER: PageHeader = { title: CATALOG_TITLE, perex: null, breadcrumbs: [] };

/**
 * The header of the current catalog page. Pages set it, the root component shows it
 * (attribute page-header) and sends it to the page in the "page-header-change" event, so a
 * website can show it in its own page header.
 */
@Injectable({
  providedIn: 'root'
})
export class PageHeaderService {

  readonly header = signal<PageHeader>(DEFAULT_HEADER);

  set(header: PageHeader) {
    this.header.set(header);
  }

  reset() {
    this.header.set(DEFAULT_HEADER);
  }
}
