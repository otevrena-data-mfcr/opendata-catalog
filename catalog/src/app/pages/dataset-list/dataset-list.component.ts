import { Component, OnInit } from '@angular/core';
import { CatalogService, DatasetQueryOptions } from 'app/services/catalog.service';
import { Dataset } from 'app/schema';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { NavFilterOption } from 'app/components/nav-filter/nav-filter.component';
import { ConfigService } from 'app/services/config.service';
import { CATALOG_PEREX, CATALOG_TITLE, PageHeaderService } from 'app/services/page-header.service';
import { SLOW_AFTER_MS } from 'app/app.component';

@Component({
    selector: 'app-dataset-list',
    templateUrl: './dataset-list.component.html',
    styleUrls: ['./dataset-list.component.scss'],
    host: {
        "class": "d-block"
    },
    standalone: false
})
export class DatasetListComponent implements OnInit {

  datasets: Partial<Dataset>[] = [];
  count: number = 0;

  themes: NavFilterOption[];
  keywords: NavFilterOption[];
  formats: NavFilterOption[];
  publishers: NavFilterOption[];

  filter: DatasetQueryOptions["filter"];

  limit = 20;

  loading: boolean = false;

  /** Loading the next page ("Načíst další"), the loaded datasets stay visible */
  loadingMore = false;

  /** The loading takes longer than SLOW_AFTER_MS */
  slow = false;

  error = false;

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

    this.publishers = this.catalog.publishers.map(item => ({ ...item, value: item.iri }));
    this.themes = this.catalog.themes.map(item => ({ ...item, value: item.iri }));
    this.keywords = this.catalog.keywords.map(item => ({ ...item, value: item.label }));
    this.formats = this.catalog.formats.map(item => ({ ...item, value: item.iri }));

    if (this.config.config.themesPrefix) {
      this.themes = this.themes.filter(theme => theme.value.startsWith(this.config.config.themesPrefix!));
    }

    this.filter = {
      hideChild: config.config.hideChild
    };
  }

  ngOnInit(): void {

    this.route.params.subscribe((params: Params) => {

      this.filter.theme = <string>params["theme"];
      this.filter.keyword = <string>params["keyword"];
      this.filter.format = <string>params["format"];
      this.filter.publisher = <string>params["publisher"];
      this.filter.search = <string>params["search"] || undefined;

      if (params["hideChild"] !== undefined) this.filter.hideChild = (<string>params["hideChild"] === "true" || params["hideChild"] === true);

      this.loadDatasets();
      window.scrollTo({ top: 0 });
    });



  }

  async loadDatasets(more = false) {

    const request = ++this.request;

    this.loading = true;
    this.loadingMore = more;
    this.error = false;
    this.slow = false;
    const slowTimer = setTimeout(() => this.slow = true, SLOW_AFTER_MS);

    if (!more) {
      this.datasets = [];
      this.count = 0;
    }

    const query: DatasetQueryOptions = {
      filter: this.filter,
      limit: this.limit,
      offset: more ? this.datasets.length : 0,
      order: "title",
    };

    try {
      const result = await this.catalog.findDatasets(query);

      if (request !== this.request) return; // the filter changed meanwhile, a newer request is running

      if (more) this.datasets.push(...result.datasets);
      else {
        this.datasets = result.datasets;
        this.count = result.count;
      }
    }
    catch (err) {
      if (request !== this.request) return;
      console.error("Opendata Catalog: loading datasets failed", err);
      this.error = true;
    }
    finally {
      clearTimeout(slowTimer);
      if (request === this.request) this.loading = false;
    }
  }

  getFilterLink(updateFilter: Partial<DatasetQueryOptions["filter"]> = {}, replace = false): any[] {
    const filter = Object.assign({}, this.filter, updateFilter);
    return ["./", JSON.parse(JSON.stringify(filter))]; // JSON parse and stringify removes undefined values
  }

  updateFilter() {
    this.router.navigate(this.getFilterLink(), { replaceUrl: true });
  }

  /** Search form: a new history entry, so the back button returns to the previous results */
  search(query: string) {
    const search = query.trim() || undefined;
    if (search === this.filter.search) return;
    this.router.navigate(this.getFilterLink({ search }));
  }

  /** Native clear button (×) of the search field: an empty field cancels the search */
  searchCleared(query: string) {
    if (!query.trim() && this.filter.search) this.search("");
  }

  /** Link that cancels the search and all filters (empty result) */
  get resetLink(): any[] {
    return ["./", JSON.parse(JSON.stringify({ hideChild: this.filter.hideChild }))];
  }

  get hasFilters() {
    return !!(this.filter.search || this.filter.theme || this.filter.keyword || this.filter.format || this.filter.publisher);
  }

  /** "1 datová sada", "2 datové sady", "5 datových sad" */
  datasetsLabel(count: number) {
    const n = Number(count);
    if (n === 1) return "datová sada";
    if (n >= 2 && n <= 4) return "datové sady";
    return "datových sad";
  }

}
