import { Component, effect, ElementRef, Input, OnInit, ViewEncapsulation } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { PageHeader, PageHeaderFact, PageHeaderService } from './services/page-header.service';
import { CatalogService } from './services/catalog.service';
import { Config, ConfigService } from './services/config.service';
import { ErrorService } from './services/error.service';

import packageJSON from "../../../package.json";

/** After this time the loading message says the catalog responds slower than usual (as on the portal) */
export const SLOW_AFTER_MS = 5000;

/**
 * Detail of the "page-header-change" event: the header of the current catalog page.
 * - title: the page's title (H1), e.g. the dataset's title
 * - perex: text below the title, or null
 * - breadcrumbs: the trail below the catalog's root ("Katalog datových sad"); url is relative
 *   to the page (e.g. "#/datasets/…"), null for the current page. Empty on the dataset list.
 * The rest of the header of a dataset's page (empty / null elsewhere):
 * - partOf: the series the dataset belongs to, "Součást: …" ({ title, url })
 * - facts: [{ kind: "frequency" | "files" | "children", text }], e.g. "Frekvence aktualizace: měsíční"
 * - documentation: URL of the documentation ("Otevřít dokumentaci", opens in a new tab)
 * - guide: { title, url } of the article in the portal's Průvodce daty, instead of documentation
 */
export interface PageHeaderChangeDetail {
  title: string;
  perex: string | null;
  breadcrumbs: { title: string; url: string | null }[];
  partOf: { title: string; url: string } | null;
  facts: PageHeaderFact[];
  documentation: string | null;
  guide: { title: string; url: string } | null;
}

@Component({
    selector: 'opendata-catalog',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    encapsulation: ViewEncapsulation.ShadowDom,
    standalone: false
})
export class AppComponent implements OnInit {

  /**
   * SPARQL endpoint to load data from
   */
  @Input() endpoint?: string; // NKOD 

  /**
   * Filter publishers shown in this catalog
   * comment out following list to show all publishers
   */
  @Input() publishers?: string; // Ministry of Finance

  /**
   * Ordering method used for sorting datasets
   * use function http://jena.apache.org/ARQ/function#collation for ordering taking into account locale. works only with Jena Fuseki SPARQL endpoint
   */
  @Input() ordering: "generic" | "arq_collation" = "generic";

  /**
   * CORS gateway for accessing dataset files' last modified date and previews in case the files are not served with CORS
   * corsGateway: "https://example.com/gateway?url="
   * corsGateway: "https://example.com/gateway/"
   */
  @Input("cors-gateway") corsGateway?: string;

  /**
   * If set to true datasets will be hidden from the dataset list
   */
  @Input("hide-child") hideChild: string = "false";

  /**
   * Show only themes with specified prefix
   */
  @Input("themes-prefix") themesPrefix?: string;

  /**
   * Contact e-mail for the error messages: "Pokud potíže trvají, napište nám na …"
   */
  @Input("contact-email") contactEmail?: string;

  /**
   * "false" hides the catalog's own page header (breadcrumbs, title, perex; on a dataset's page
   * also "Součást", facts, documentation / Průvodce daty), for a website that shows them in its
   * own page header (from the "page-header-change" event)
   */
  @Input("page-header") pageHeader: string = "true";

  get showPageHeader() { return this.pageHeader !== "false"; }

  state: "loading" | "ready" | "error" = "loading";

  /** The loading takes longer than SLOW_AFTER_MS */
  slow = false;

  private navigated = false;

  constructor(
    private router: Router,
    private configService: ConfigService,
    private catalogService: CatalogService,
    public errorService: ErrorService,
    public pageHeaderService: PageHeaderService,
    private element: ElementRef<HTMLElement>,
  ) {
    // Tell the page where the catalog is, on every change of the page header
    effect(() => this.emitPageHeader(this.pageHeaderService.header()));

    this.scrollToTopOnNewPage();
  }

  /**
   * Scrolling between the pages of the catalog, as between the pages of the portal:
   * - opening another page (list → dataset, dataset → dataset, dataset → list by a link) starts
   *   at the top; the router only swaps the content, so the scroll position would stay
   * - back and forward return to where the page was left; the browser restores it too early,
   *   while the list is still loading and the page is short, so it is restored once the page is
   *   long enough (or the user scrolls)
   * A new filter, sort or page of the list keeps its own scrolling (dataset-list scrollToResults).
   */
  private scrollToTopOnNewPage() {
    let trigger: NavigationStart["navigationTrigger"];
    let lastPage: string | null = null;
    const positions = new Map<string, number>(); // URL → where it was left
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        trigger = event.navigationTrigger;
        positions.set(this.router.url, window.scrollY);
        return;
      }
      if (!(event instanceof NavigationEnd)) return;
      if (trigger === "popstate") {
        const saved = positions.get(event.urlAfterRedirects);
        if (saved) this.restoreScroll(saved);
      }
      // The page without its parameters: /datasets, /datasets/<iri>, /not-found
      const tree = this.router.parseUrl(event.urlAfterRedirects);
      const segments = tree.root.children["primary"]?.segments ?? [];
      const page = segments.map(segment => segment.path).join("/");
      if (lastPage !== null && page !== lastPage && trigger !== "popstate") {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }
      lastPage = page;
    });
  }

  /** Scrolls to `top` as soon as the page is long enough, for at most 10 s; stops if the user scrolls */
  private restoreScroll(top: number) {
    const started = Date.now();
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    const events = ["wheel", "touchstart", "keydown"];
    events.forEach(name => window.addEventListener(name, cancel, { once: true, passive: true }));
    const done = () => events.forEach(name => window.removeEventListener(name, cancel));
    const attempt = () => {
      if (cancelled) return done();
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max >= top - 1) {
        window.scrollTo({ top, left: 0, behavior: "instant" });
        return done();
      }
      if (Date.now() - started > 10000) return done();
      setTimeout(attempt, 100);
    };
    attempt();
  }

  /**
   * Dispatches "page-header-change" on <opendata-catalog>. It bubbles, so the page can listen on
   * the element or on document. Listen before catalog.js loads, or right after it: the first
   * event comes after the catalog loads its data.
   */
  private emitPageHeader(header: PageHeader) {
    const crumbs = header.breadcrumbs;
    const url = (link: any[]) => "#" + this.router.serializeUrl(this.router.createUrlTree(link));
    const detail: PageHeaderChangeDetail = {
      title: header.title,
      perex: header.perex,
      breadcrumbs: crumbs.map((crumb, i) => ({
        title: crumb.title,
        url: crumb.link && i < crumbs.length - 1 ? url(crumb.link) : null,
      })),
      partOf: header.partOf ? { title: header.partOf.title, url: url(header.partOf.link) } : null,
      facts: header.facts ?? [],
      documentation: header.documentation ?? null,
      guide: header.guide ?? null,
    };
    this.element.nativeElement.dispatchEvent(new CustomEvent("page-header-change", { detail, bubbles: true }));
  }

  ngOnInit(): void {

    if (!this.endpoint) {
      throw new Error("Endpoint property of <opendata-catalog> is required.")
    }

    const config: Config = {
      endpoint: this.endpoint,
      publishers: this.publishers ? this.publishers?.split(",") : undefined,
      ordering: this.ordering,
      corsGateway: this.corsGateway,
      hideChild: this.hideChild ? !!JSON.parse(this.hideChild) : false,
      themesPrefix: this.themesPrefix,
      contactEmail: this.contactEmail?.trim() || undefined,
    };

    this.initApp(config);
  }

  async initApp(config: Config) {

    console.log(`%cOpendata Catalog
%cVersion: ${packageJSON.version}
Configuration: ${JSON.stringify(config, undefined, 2)}`, "font-weight:bold", "font-weight:normal");

    this.configService.setConfig(config);

    await this.load();
  }

  /**
   * Loads the filters (themes, keywords, formats, publishers) the dataset list needs, then
   * starts routing. Until then the catalog shows a loading message, on failure a warning with
   * a retry button.
   */
  async load() {
    this.state = "loading";
    this.slow = false;
    const slowTimer = setTimeout(() => this.slow = true, SLOW_AFTER_MS);

    try {
      await this.catalogService.loadFilters();
      this.state = "ready";
    }
    catch (err) {
      console.error("Opendata Catalog: loading the catalog failed", err);
      this.state = "error";
      return;
    }
    finally {
      clearTimeout(slowTimer);
    }

    if (!this.navigated) {
      this.navigated = true;
      this.router.initialNavigation();
    }
  }
}
