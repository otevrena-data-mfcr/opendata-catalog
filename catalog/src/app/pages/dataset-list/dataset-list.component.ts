import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { SLOW_AFTER_MS } from 'app/app.component';
import { Facet } from 'app/components/filter-panel/filter-panel.component';
import { CatalogService, DatasetFilter, DatasetView, SeriesItem, DatasetListItem, DatasetQueryOptions, FacetCounts, FacetKey } from 'app/services/catalog.service';
import { ConfigService } from 'app/services/config.service';
import { CATALOG_PEREX, CATALOG_TITLE, PageHeaderService } from 'app/services/page-header.service';

/** A filter value with its label, from CatalogService.loadFilters() */
interface FilterValue {
  value: string;
  label: string;
}

/** Facets of the filter panel, in the design's order (proposal/design/navrh/Katalog.dc.html) */
const FACETS: { key: FacetKey, label: string, chipLabel: string, searchLabel?: string, noMatchText?: string }[] = [
  { key: "themes", label: "Téma", chipLabel: "Téma", searchLabel: "Najít téma", noMatchText: "Žádné téma neodpovídá hledanému textu." },
  { key: "publishers", label: "Poskytovatel", chipLabel: "Poskytovatel" },
  { key: "formats", label: "Formát dat", chipLabel: "Formát" },
];

/** URL (matrix) parameters of the filters; several values are separated by commas */
const URL_PARAMS: Record<FacetKey, string> = { themes: "theme", publishers: "publisher", formats: "format" };

export type SortOrder = "az" | "za";

/** What the URL holds: the filter, the page and the sort order */
type ListState = DatasetFilter & { page: number, sort: SortOrder };

/** Changes of these mean a new search: back to page 1 and the view "datasets" (see expectedView) */
const FILTER_KEYS: (keyof DatasetFilter)[] = ["search", "themes", "publishers", "formats", "keyword"];

@Component({
  selector: 'app-dataset-list',
  templateUrl: './dataset-list.component.html',
  styleUrls: ['./dataset-list.component.scss'],
  standalone: false
})
/** Sort orders of the list (design: "Řadit podle"); "Naposledy aktualizované" needs dates in the data */
export class DatasetListComponent implements OnInit {

  datasets: DatasetListItem[] = [];
  count: number = 0;

  /** Number of results of each view, for the switch (known after the first answer) */
  viewCounts: Partial<Record<DatasetView, number>> = {};

  /** Block "Odpovídající soubory": series matching the search and filters (view "datasets") */
  series: SeriesItem[] = [];
  seriesCount = 0;
  seriesExpanded = false;

  /** Series shown before "Zobrazit všechny" */
  readonly seriesShown = 5;

  /** Values of each facet with their labels, in a stable order (most datasets first) */
  values: Record<FacetKey, FilterValue[]>;

  /** Live counts for the current filter; null until the first answer */
  facetCounts: FacetCounts | null = null;

  filter: DatasetFilter;

  page = 1;
  sort: SortOrder = "az";

  /** Datasets per page */
  limit = 10;

  loading: boolean = false;

  /**
   * Loading with results on the screen (another filter, page or sort): the old results stay,
   * dimmed, with a spinner at the count (design: KatalogStavy.dc.html, state 2), so the page
   * doesn't flash. Without results (first load) the skeleton cards show instead.
   */
  updating = false;

  /** The loading takes longer than SLOW_AFTER_MS */
  slow = false;

  error = false;

  /** Mobile: the filter panel is open */
  filtersOpen = false;

  /** Filter panel, active filters (chips) and page links, recomputed by refresh() */
  facets: Facet[] = [];
  chips: { label: string, remove: () => void }[] = [];
  pages: (number | null)[] = [];
  /** Page links on phones (up to 760 px): one page around the current one, so they fit one line */
  pagesNarrow: (number | null)[] = [];

  @ViewChild("results") resultsEl?: ElementRef<HTMLElement>;

  /** Number of the latest request; answers to older requests (previous filter) are ignored */
  private request = 0;

  constructor(
    public catalog: CatalogService,
    private route: ActivatedRoute,
    private router: Router,
    private config: ConfigService,
    pageHeader: PageHeaderService,
  ) {
    pageHeader.set({ title: CATALOG_TITLE, perex: CATALOG_PEREX, breadcrumbs: [] });

    const prefix = this.config.config.themesPrefix;
    this.values = {
      themes: this.catalog.themes
        .filter(item => !prefix || item.iri.startsWith(prefix))
        .map(item => ({ value: item.iri, label: item.label })),
      publishers: this.catalog.publishers.map(item => ({ value: item.iri, label: item.label })),
      formats: this.catalog.formats.map(item => ({ value: item.iri, label: item.label })),
    };

    this.filter = { view: this.defaultView };
  }

  ngOnInit(): void {

    this.route.params.subscribe((params: Params) => {

      const list = (name: string) => (<string>params[name] || "").split(",").filter(Boolean);

      const filter: DatasetFilter = {
        themes: list(URL_PARAMS.themes),
        publishers: list(URL_PARAMS.publishers),
        formats: list(URL_PARAMS.formats),
        keyword: <string>params["keyword"] || undefined,
        search: <string>params["search"] || undefined,
      };
      // view=series|datasets; hideChild=true|false of the earlier links (catalog 1.x and before the views)
      const hideChild = params["hideChild"] === undefined ? undefined : String(params["hideChild"]) === "true";
      filter.view = params["view"] === "series" || params["view"] === "datasets" ? params["view"]
        : hideChild !== undefined ? (hideChild ? "series" : "datasets")
        : this.expectedView(filter);
      if (!this.catalog.hasSeries) filter.view = undefined;

      const pageChanged = this.page !== (Number(params["page"]) || 1);
      this.filter = filter;
      this.page = Math.max(1, Math.floor(Number(params["page"]) || 1));
      this.sort = params["sort"] === "za" ? "za" : "az";

      this.refresh();
      this.loadDatasets();
      if (pageChanged) this.scrollToResults();
    });
  }

  /**
   * The view of the list (DatasetView). Browsing: the attribute hide-child, true = "series"
   * (the overview). Searching or filtering: "datasets", the single datasets that hold the data;
   * the matching series are in the block "Odpovídající soubory". The user can switch; the next
   * change of the search or filters goes back to "datasets".
   */
  private expectedView(filter: DatasetFilter): DatasetView | undefined {
    if (!this.catalog.hasSeries) return undefined;
    return this.hasFilter(filter) ? "datasets" : this.defaultView;
  }

  private get defaultView(): DatasetView | undefined {
    if (!this.catalog.hasSeries) return undefined;
    return this.config.config.hideChild ? "series" : "datasets";
  }

  /** The block "Odpovídající soubory": the view "datasets" with a search or filter, on page 1 */
  get showSeries() {
    return this.filter.view === "datasets" && this.hasFilter(this.filter) && this.page === 1;
  }

  private hasFilter(filter: DatasetFilter) {
    return !!(filter.search || filter.keyword || filter.themes?.length || filter.publishers?.length || filter.formats?.length);
  }

  async loadDatasets() {

    const request = ++this.request;

    this.loading = true;
    this.updating = this.datasets.length > 0 && !this.error;
    this.error = false;
    this.slow = false;
    const slowTimer = setTimeout(() => this.slow = true, SLOW_AFTER_MS);

    if (!this.updating) {
      this.datasets = [];
      this.count = 0;
      this.viewCounts = {};
    }

    const query: DatasetQueryOptions = {
      filter: this.filter,
      limit: this.limit,
      offset: (this.page - 1) * this.limit,
      order: this.sort === "za" ? "title-desc" : "title",
    };

    // Live counts of the filter values, in parallel; without them the panel keeps the last ones.
    // Counted in the view "datasets": choosing a value switches to it (expectedView), so the count
    // says how many results the click gives.
    this.catalog.getFacetCounts({ ...this.filter, view: this.catalog.hasSeries ? "datasets" : undefined })
      .then(counts => { if (request === this.request) { this.facetCounts = counts; this.refresh(); } })
      .catch(err => console.error("Opendata Catalog: loading filter counts failed", err));

    // Matching series, in parallel; on an error the block just isn't shown
    const seriesKey = this.seriesKey();
    if (!this.showSeries) {
      this.series = [];
      this.seriesCount = 0;
    } else if (seriesKey !== this.loadedSeriesKey) {
      this.seriesExpanded = false;
      this.catalog.findSeries(this.filter)
        .then(result => {
          if (request !== this.request) return;
          this.series = result.series;
          this.seriesCount = result.count;
          this.loadedSeriesKey = seriesKey;
        })
        .catch(err => {
          if (request !== this.request) return;
          console.error("Opendata Catalog: loading matching series failed", err);
          this.series = [];
          this.seriesCount = 0;
        });
    }
    if (!this.showSeries) this.loadedSeriesKey = null;

    try {
      const result = await this.catalog.findDatasets(query);

      if (request !== this.request) return; // the filter changed meanwhile, a newer request is running

      this.datasets = result.datasets;
      this.count = result.count;
      this.viewCounts = result.viewCounts;
      this.refresh();
    }
    catch (err) {
      if (request !== this.request) return;
      console.error("Opendata Catalog: loading datasets failed", err);
      this.error = true;
      this.datasets = [];
      this.count = 0;
    }
    finally {
      clearTimeout(slowTimer);
      if (request === this.request) {
        this.loading = false;
        this.updating = false;
      }
    }
  }

  /** The series block depends on the search and filters only (not on the sort) */
  private loadedSeriesKey: string | null = null;

  private seriesKey() {
    const { view, ...filter } = this.filter;
    return JSON.stringify(filter);
  }

  /** Recomputes the filter panel, the chips and the page links */
  private refresh() {
    this.facets = this.buildFacets();
    this.chips = this.buildChips();
    this.pages = this.buildPages(2);
    this.pagesNarrow = this.buildPages(1);
  }

  // --- Filter panel ----------------------------------------------------------------------

  private buildFacets(): Facet[] {
    return FACETS
      // One publisher (e.g. the catalog of one organization): nothing to choose
      .filter(facet => facet.key !== "publishers" || this.values.publishers.length > 1)
      .map(facet => ({
        key: facet.key,
        label: facet.label,
        searchLabel: facet.searchLabel,
        noMatchText: facet.noMatchText,
        options: this.values[facet.key].map(item => ({
          value: item.value,
          label: item.label,
          count: this.facetCounts ? (this.facetCounts[facet.key].get(item.value) ?? 0) : null,
          checked: !!this.filter[facet.key]?.includes(item.value),
        })),
      }));
  }

  toggleValue(key: FacetKey, value: string) {
    const current = this.filter[key] || [];
    const next = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
    this.navigate({ [key]: next }, true);
  }

  /** "Vymazat filtry": the filter panel only, the search stays */
  clearFacets() {
    this.navigate({ themes: [], publishers: [], formats: [], keyword: undefined }, true);
  }

  // --- Active filters (chips) ------------------------------------------------------------

  private buildChips(): { label: string, remove: () => void }[] {
    const chips: { label: string, remove: () => void }[] = [];
    if (this.filter.search) chips.push({ label: `Text: „${this.filter.search}“`, remove: () => this.navigate({ search: undefined }) });
    for (const facet of FACETS) {
      for (const value of this.filter[facet.key] || []) {
        const label = this.values[facet.key].find(item => item.value === value)?.label ?? value;
        chips.push({ label: `${facet.chipLabel}: ${label}`, remove: () => this.toggleValue(facet.key, value) });
      }
    }
    if (this.filter.keyword) chips.push({ label: `Klíčové slovo: ${this.filter.keyword}`, remove: () => this.navigate({ keyword: undefined }, true) });
    return chips;
  }

  /** "Zrušit všechny filtry": search and filters */
  clearAll() {
    this.navigate({ search: undefined, themes: [], publishers: [], formats: [], keyword: undefined });
  }

  get hasFilters() {
    return this.chips.length > 0;
  }

  /** Selected filter values (without the search), for the mobile button "Zobrazit filtry (N)" */
  get filterCount() {
    return (this.filter.themes?.length || 0) + (this.filter.publishers?.length || 0) + (this.filter.formats?.length || 0) + (this.filter.keyword ? 1 : 0);
  }

  // --- Search, child datasets, sort ------------------------------------------------------

  /** Search form: a new history entry, so the back button returns to the previous results */
  search(query: string) {
    const search = query.trim() || undefined;
    if (search === this.filter.search) return;
    this.navigate({ search });
  }

  /** Native clear button (×) of the search field: an empty field cancels the search */
  searchCleared(query: string) {
    if (!query.trim() && this.filter.search) this.search("");
  }

  /** Switch "Soubory datových sad a samostatné sady" / "Jednotlivé datové sady" */
  setView(view: DatasetView) {
    if (view !== this.filter.view) this.navigate({ view }, true);
  }

  sortBy(sort: string) {
    this.navigate({ sort: sort === "za" ? "za" : "az" }, true);
  }

  // --- Pages -------------------------------------------------------------------------------

  get pageCount() {
    return Math.max(1, Math.ceil(this.count / this.limit));
  }

  /**
   * Page links: the first and last page, the current one and `radius` pages around it; null = "…".
   * Always the same number of links (2 × radius + 5), so the pager doesn't change width.
   * 59 pages, page 7: radius 2 (desktop) 1 … 5 6 7 8 9 … 59, radius 1 (phone) 1 … 6 7 8 … 59.
   * All pages when there are at most 2 × radius + 5 (9 on desktop, 7 on a phone).
   */
  private buildPages(radius: number): (number | null)[] {
    const last = this.pageCount;
    if (last <= 2 * radius + 5) return Array.from({ length: last }, (_, i) => i + 1);
    const from = Math.max(2, Math.min(this.page - radius, last - 2 * radius - 1));
    const to = Math.min(last - 1, Math.max(this.page + radius, 2 * radius + 2));
    const pages: (number | null)[] = [1];
    if (from > 2) pages.push(null);
    for (let n = from; n <= to; n++) pages.push(n);
    if (to < last - 1) pages.push(null);
    pages.push(last);
    return pages;
  }

  /** A new history entry: "back" returns to the previous page */
  goToPage(page: number) {
    if (page < 1 || page > this.pageCount || page === this.page) return;
    this.navigate({ page });
  }

  /** After a page change, the top of the results is in view (the filter panel stays where it is) */
  private scrollToResults() {
    setTimeout(() => {
      const el = this.resultsEl?.nativeElement;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    });
  }

  // --- URL ---------------------------------------------------------------------------------

  /**
   * Link to the list with a change (matrix parameters, e.g. #/datasets;theme=…;search=…;page=2).
   * A change of the search or filters starts again on page 1 in the view "datasets"
   * (expectedView); other changes (sort, view) go to page 1 too.
   */
  getFilterLink(change: Partial<ListState> = {}): any[] {
    const next: ListState = { ...this.filter, page: this.page, sort: this.sort, ...change };
    if (!("page" in change)) next.page = 1;
    if (FILTER_KEYS.some(key => key in change)) next.view = this.expectedView(next);

    const params: Params = {};
    for (const key of Object.keys(URL_PARAMS) as FacetKey[]) {
      if (next[key]?.length) params[URL_PARAMS[key]] = next[key]!.join(",");
    }
    if (next.keyword) params["keyword"] = next.keyword;
    if (next.search) params["search"] = next.search;
    if (next.view && next.view !== this.expectedView(next)) params["view"] = next.view;
    if (next.sort !== "az") params["sort"] = next.sort;
    if (next.page > 1) params["page"] = String(next.page);
    return ["./", params];
  }

  /** replace: filter clicks replace the history entry, so "back" leaves the list (not every click) */
  private navigate(change: Partial<ListState>, replace = false) {
    this.router.navigate(this.getFilterLink(change), { replaceUrl: replace });
  }

  /** "1 datová sada", "2 datové sady", "5 datových sad" */
  datasetsLabel(count: number) {
    const n = Number(count);
    if (n === 1) return "datová sada";
    if (n >= 2 && n <= 4) return "datové sady";
    return "datových sad";
  }

}
