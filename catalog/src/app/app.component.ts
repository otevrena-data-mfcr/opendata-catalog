import { Component, Input, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { CatalogService } from './services/catalog.service';
import { Config, ConfigService } from './services/config.service';
import { ErrorService } from './services/error.service';

import packageJSON from "../../../package.json";

/** After this time the loading message says the catalog responds slower than usual (as on the portal) */
export const SLOW_AFTER_MS = 5000;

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

  state: "loading" | "ready" | "error" = "loading";

  /** The loading takes longer than SLOW_AFTER_MS */
  slow = false;

  private navigated = false;

  constructor(
    private router: Router,
    private configService: ConfigService,
    private catalogService: CatalogService,
    public errorService: ErrorService
  ) { }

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
