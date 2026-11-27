import { Injectable, signal } from '@angular/core';

/** One step of the trail below the catalog's root ("Katalog datových sad") */
export interface Crumb {
  title: string;
  /** Router commands, e.g. ["/datasets", iri]; none for the current page */
  link?: any[];
}

/**
 * The breadcrumb trail of the current catalog page, below the catalog's root: e.g. the parent
 * datasets and the dataset on the dataset page, nothing on the dataset list. Pages set it,
 * the root component shows it (attribute breadcrumbs) and sends it to the page in the
 * "breadcrumbs-change" event, so a website can show it in its own breadcrumbs.
 */
@Injectable({
  providedIn: 'root'
})
export class BreadcrumbsService {

  readonly items = signal<Crumb[]>([]);

  set(items: Crumb[]) {
    this.items.set(items);
  }
}
