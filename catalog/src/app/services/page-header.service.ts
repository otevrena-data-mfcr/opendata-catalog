import { Injectable, signal } from '@angular/core';

/** One step of the breadcrumb trail below the catalog's root ("Katalog datových sad") */
export interface Crumb {
  title: string;
  /** Router commands, e.g. ["/datasets", iri]; none for the current page */
  link?: any[];
}

/** The header of the current catalog page: breadcrumbs, title (H1) and perex */
export interface PageHeader {
  title: string;
  perex: string | null;
  /** Trail below the catalog's root; empty on the dataset list */
  breadcrumbs: Crumb[];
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
