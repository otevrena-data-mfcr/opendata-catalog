import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { Dataset, Distribution } from 'app/schema';

import { PageHeaderService } from 'app/services/page-header.service';
import { CatalogService, DatasetListItem } from 'app/services/catalog.service';
import { SLOW_AFTER_MS } from 'app/app.component';
import { fold } from 'app/lib/search';



/** Origin and the last part of the path of an address (…/pruvodce-daty/monitor/ -> monitor) */
function parseUrl(address: string): { origin: string, slug: string } | null {
  try {
    const url = new URL(address);
    const slug = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() ?? "").replace(/\.html$/, "");
    return slug ? { origin: url.origin, slug } : null;
  }
  catch {
    return null;
  }
}

@Component({
    selector: 'app-dataset-view',
    templateUrl: './dataset-view.component.html',
    styleUrls: ['./dataset-view.component.scss'],
    standalone: false
})
export class DatasetViewComponent implements OnInit, OnDestroy {

  dataset?: Dataset;
  /** Parts of this dataset (a series), as cards of the list */
  childDatasets: DatasetListItem[] = [];

  /** "Filtrovat podle názvu" on a series' page (design: Nadrazena.dc.html) */
  childTerm = "";
  parentDatasets: Pick<Dataset, "iri" | "title">[] = [];

  loading = false;

  /** The loading takes longer than SLOW_AFTER_MS */
  slow = false;

  error = false;

  private iri?: string;

  /** Number of the latest request; answers for a previously opened dataset are ignored */
  private request = 0;

  private paramsSubscription = this.route.params.subscribe(params => this.loadDataset(params["iri"]));

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private catalog: CatalogService,
    private pageHeader: PageHeaderService,
  ) { }

  ngOnInit(): void {
  }

  ngOnDestroy() {
    this.paramsSubscription.unsubscribe();
  }

  async loadDataset(iri: string) {

    const request = ++this.request;

    this.iri = iri;
    this.pageHeader.reset();
    this.dataset = undefined;
    this.childDatasets = [];
    this.childTerm = "";
    this.parentDatasets = [];
    this.loading = true;
    this.error = false;
    this.slow = false;
    const slowTimer = setTimeout(() => this.slow = true, SLOW_AFTER_MS);

    try {
      // LOAD DATASET
      let dataset: Dataset;
      try {
        dataset = await this.catalog.getDataset(iri);
      }
      catch (err) {
        if (err instanceof HttpErrorResponse && err.status === 404) {
          if (request === this.request) this.router.navigate(["/not-found"], { skipLocationChange: true });
          return;
        }
        throw err;
      }
      if (request !== this.request) return; // another dataset was opened meanwhile

      // LOAD CHILD DATASETS
      const children = await this.catalog.findChildDatasets(iri);
      children.sort((a, b) => a.title.localeCompare(b.title, "cs"));
      const cards = await this.catalog.getDatasetCards(children.map(child => child.iri));
      const childDatasets: DatasetListItem[] = children.map(child => ({ formats: [], parts: 0, ...child, ...cards.get(child.iri), parentTitle: undefined }));

      // LOAD PARENT DATASETS
      const parentDatasets = await this.loadParentDatasets(dataset);

      if (request !== this.request) return;

      // Show the page at once, so it doesn't build up piece by piece
      this.dataset = dataset;
      this.childDatasets = childDatasets;
      this.parentDatasets = parentDatasets;
      this.pageHeader.set({
        title: dataset.title,
        // The description as perex, unless it only repeats the title (HANDOFF.md, section 5)
        perex: dataset.description && dataset.description.trim() !== dataset.title.trim() ? dataset.description : null,
        breadcrumbs: [
          ...parentDatasets.map(parent => ({ title: parent.title, link: ["/datasets", parent.iri] })),
          { title: dataset.title },
        ],
        // The rest of the design's header: "Součást", documentation or Průvodce daty, facts
        partOf: this.parent ? { title: this.parent.title, link: ["/datasets", this.parent.iri] } : undefined,
        guide: this.guideArticle ?? undefined,
        documentation: dataset.documentation && !this.guideArticle ? dataset.documentation : undefined,
        facts: [
          ...(dataset.accrualPeriodicity ? [{ kind: "frequency" as const, text: `Frekvence aktualizace: ${dataset.accrualPeriodicity}` }] : []),
          ...(dataset.distributions?.length ? [{ kind: "files" as const, text: this.filesLabel(dataset.distributions.length) }] : []),
          ...(childDatasets.length ? [{ kind: "children" as const, text: this.childrenLabel(childDatasets.length) }] : []),
        ],
      });
    }
    catch (err) {
      if (request !== this.request) return;
      console.error("Opendata Catalog: loading the dataset failed", err);
      this.error = true;
    }
    finally {
      clearTimeout(slowTimer);
      if (request === this.request) this.loading = false;
    }
  }

  /**
   * The documentation is an article of the portal's Průvodce daty: the portal links each dataset
   * to its article twice (opendata-portal/topic-dataset.ttl), as a theme (…/topics/monitor) and
   * as foaf:page (the article, …/topics/monitor or …/pruvodce-daty/monitor/). Same site and the
   * same last part of the address as a theme: the card "Více o těchto datech v Průvodci daty"
   * with the theme's title instead of "Otevřít dokumentaci" (design: Detail.dc.html).
   */
  get guideArticle(): { url: string, title: string } | null {
    const url = this.dataset?.documentation;
    if (!url) return null;
    const doc = parseUrl(url);
    if (!doc) return null;
    const theme = this.dataset!.themes.find(theme => {
      const iri = parseUrl(theme.iri);
      return iri && iri.origin === doc.origin && iri.slug === doc.slug;
    });
    return theme ? { url, title: theme.title } : null;
  }

  /** The series this dataset belongs to (the closest parent), for "Součást: …" */
  get parent() {
    return this.parentDatasets[this.parentDatasets.length - 1];
  }

  /** Parts matching "Filtrovat podle názvu" (case and diacritics don't matter) */
  get filteredChildren(): DatasetListItem[] {
    const term = fold(this.childTerm).trim();
    return term ? this.childDatasets.filter(child => fold(child.title).includes(term)) : this.childDatasets;
  }

  /** "114 podřízených datových sad" */
  childrenLabel(count: number) {
    if (count === 1) return "1 podřízená datová sada";
    if (count >= 2 && count <= 4) return `${count} podřízené datové sady`;
    return `${count} podřízených datových sad`;
  }

  /** "3 datové soubory" */
  filesLabel(count: number) {
    if (count === 1) return "1 datový soubor";
    if (count >= 2 && count <= 4) return `${count} datové soubory`;
    return `${count} datových souborů`;
  }

  retry() {
    if (this.iri) this.loadDataset(this.iri);
  }

  async loadParentDatasets(dataset: Dataset) {
    const parentDatasets: Pick<Dataset, "iri" | "title">[] = [];

    let iri: string | undefined = dataset.iri;
    let parent: Pick<Dataset, "iri" | "title"> | undefined;

    do {
      parent = await this.catalog.getDatasetParent(iri).catch(err => undefined);

      if (parent) parentDatasets.unshift(parent);

      iri = parent?.iri;

    } while (iri);

    return parentDatasets;
  }

}
