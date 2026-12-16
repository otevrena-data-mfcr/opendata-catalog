import { Injectable } from '@angular/core';
import { ConfigService } from './config.service';

import { DocumentFields, SparqlService } from "app/services/sparql.service";
import { Dataset, Distribution } from 'app/schema';

import { buildQuery, QueryDefinition } from "app/lib/sparql-builder";
import { searchCondition, searchStems } from "app/lib/search";
import { HttpErrorResponse } from '@angular/common/http';

/** Filters of the dataset list; within a group OR (any of the values), between groups AND */
export interface DatasetFilter {
  themes?: string[];
  publishers?: string[];
  /** Format IRIs; a series matches the formats of its parts */
  formats?: string[];
  /** Not in the filter panel (design), but the keyword links on the dataset page use it */
  keyword?: string;
  /** Which datasets the list shows (DatasetView); none = all */
  view?: DatasetView;
  /** Full-text query: every word in the title or description (app/lib/search.ts) */
  search?: string;
}

/**
 * The two views of the list: "series" = series and stand-alone datasets (top level, nothing
 * that is a part of a series), "datasets" = single datasets (no series, the parts at any depth).
 * Stand-alone datasets are in both. A series matches by itself (its title, description, themes)
 * and by the formats of its parts (FORMAT_PATH).
 */
export type DatasetView = "series" | "datasets";

/** A series of the block "Odpovídající soubory" */
export interface SeriesItem {
  iri: string;
  title: string;
  parentTitle?: string;
  parts: number;
}

export type FacetKey = "themes" | "publishers" | "formats";

/** Live counts: for each facet, value IRI -> number of datasets */
export type FacetCounts = Record<FacetKey, Map<string, number>>;

/** One result of the dataset list: what its card shows (design: Katalog.dc.html) */
export interface DatasetListItem {
  iri: string;
  title: string;
  description?: string;
  /** Format codes from the EU file-type IRIs (CSV, XLSX, JSON_LD…); a series has its parts' formats */
  formats: string[];
  /** Title of the series the dataset belongs to */
  parentTitle?: string;
  /** Number of direct parts; more than 0 = a series */
  parts: number;
}

export interface DatasetQueryOptions {
  limit?: number;
  offset?: number;
  /** By title, A–Z or Z–A */
  order?: "title" | "title-desc";
  filter: DatasetFilter;
}

/**
 * Formats of a dataset: of its own distributions and, for a series, of its parts (at any depth),
 * so a series shows and matches the formats of the data it contains (design: Katalog.dc.html).
 */
const FORMAT_PATH = "(^dct:isPartOf)*/dcat:distribution/dct:format";

/** Data services (API) of a dataset, of its own or (a series) of a part, like FORMAT_PATH */
const SERVICE_PATH = "(^dct:isPartOf)*/dcat:distribution/dcat:accessService";

/**
 * The "format" API in the filter "Formát dat": datasets with a data service. Not a file format
 * IRI, so a plain value; in the URL format=api.
 */
export const API_FORMAT = "api";
export const API_FORMAT_LABEL = "API (datová služba)";

/**
 * Label of the update frequency (dct:accrualPeriodicity, EU vocabulary "frequency"). "nikdy"
 * (NEVER: closed data, e.g. one period of a MONITOR series) sounds like nobody maintains the
 * data, so it says what it means.
 */
function periodicityLabel(label?: string): string | undefined {
  return label === "nikdy" ? "neaktualizuje se (uzavřená data)" : label;
}

enum Prefix {
  dct = "http://purl.org/dc/terms/",
  dcat = "http://www.w3.org/ns/dcat#",
  xml = "http://www.w3.org/2001/XMLSchema#",
  rdf = "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
  skos = "http://www.w3.org/2004/02/skos/core#",
  foaf = "http://xmlns.com/foaf/0.1/",
  rpp = "https://slovník.gov.cz/legislativní/sbírka/111/2009/pojem/",
  iana = "http://www.iana.org/assignments/media-types/",
  pu = "https://data.gov.cz/slovník/podmínky-užití/",
};


@Injectable({
  providedIn: 'root'
})
export class CatalogService {

  themes: { iri: string, label: string, count: string }[] = [];
  formats: { iri: string, label: string, count: string }[] = [];
  publishers: { iri: string, label: string, count: string }[] = [];

  /** The catalog has series (datasets with parts); without them the list has one view only */
  hasSeries = false;

  lang: string = "cs";

  constructor(
    private configService: ConfigService,
    private sparql: SparqlService,
  ) { }

  async loadFilters() {
    return Promise.all([
      this.getThemes().then(themes => this.themes = themes),
      // File formats and "API (datová služba)", most datasets first
      Promise.all([this.getFormats(), this.countWithApi()]).then(([formats, api]) => {
        this.formats = [...formats, { iri: API_FORMAT, label: API_FORMAT_LABEL, count: String(api) }]
          .sort((a, b) => Number(b.count) - Number(a.count));
      }),
      this.getPublishers().then(publishers => this.publishers = publishers),
      this.sparql.query<{ iri: string }>(`${this.createPrefixes(["dct", "dcat"])}
        SELECT ?iri WHERE { ?part dct:isPartOf ?iri . ${this.createPublisherFilter("?iri")} } LIMIT 1`)
        .then(rows => this.hasSeries = rows.length > 0),
    ]);
  }

  /** Number of datasets with a data service (API), for the order of the format filter */
  private async countWithApi() {
    const query = `${this.createPrefixes(["dct", "dcat"])}
      SELECT (COUNT(DISTINCT ?iri) AS ?count)
      WHERE {
        ?iri a dcat:Dataset .
        FILTER EXISTS { ?iri ${SERVICE_PATH} ?service }
        ${this.createPublisherFilter("?iri")}
      }`;
    return this.sparql.query<{ count: string }>(query).then(rows => Number(rows[0]?.count ?? 0));
  }

  /**
   * Where clause of the dataset list for a filter. except leaves one facet out: its live counts
   * show how many datasets each of its values adds to the other filters (design: Katalog.dc.html).
   */
  private datasetQuery(filter: DatasetFilter, except?: FacetKey): QueryDefinition {

    const query: QueryDefinition = {
      prefixes: Prefix,
      where: [
        { s: "?iri", po: [{ p: "a", o: "dcat:Dataset" }, { p: "dct:title", o: "?title" }] },
        { s: "?iri", p: "dct:description", o: "?description", optional: true, optionalFilter: `LANG(?description) = '${this.lang}'` },
      ],
      filter: [`LANG(?title) = '${this.lang}'`],
    };

    const stems = filter.search ? searchStems(filter.search) : [];
    if (stems.length) query.filter!.push(searchCondition(stems, ["?title", "?description"]));

    if (filter.view === "series") query.filter!.push({ ne: true, condition: "{ ?iri dct:isPartOf ?isPart }" });
    if (filter.view === "datasets") query.filter!.push({ ne: true, condition: "{ ?viewPart dct:isPartOf ?iri }" });

    // One group: the dataset has any of the values (EXISTS, so rows aren't multiplied). Each group
    // has its own variable: inside EXISTS a variable bound outside (?value of getFacetCounts) would
    // be the same variable.
    const anyOf = (key: FacetKey, path: string, values?: string[]) => {
      if (except === key || !values?.length) return;
      query.filter!.push({ condition: `EXISTS { ?iri ${path} ?${key}Value . VALUES ?${key}Value { ${values.map(v => `<${v}>`).join(" ")} } }` });
    };
    anyOf("themes", "dcat:theme", filter.themes);
    anyOf("publishers", "dct:publisher", filter.publishers);

    // Formats: any of the file formats, or a data service (API)
    if (except !== "formats" && filter.formats?.length) {
      const fileFormats = filter.formats.filter(format => format !== API_FORMAT);
      const conditions = [
        ...(fileFormats.length ? [`EXISTS { ?iri ${FORMAT_PATH} ?formatsValue . VALUES ?formatsValue { ${fileFormats.map(v => `<${v}>`).join(" ")} } }`] : []),
        ...(filter.formats.includes(API_FORMAT) ? [`EXISTS { ?iri ${SERVICE_PATH} ?formatsService }`] : []),
      ];
      query.filter!.push({ condition: conditions.join(" || ") });
    }

    if (filter.keyword) {
      query.where!.push({ s: "?iri", p: "dcat:keyword", o: "?keyword" });
      query.filter!.push(`?keyword = ${JSON.stringify(filter.keyword)}@${this.lang}`);
    }

    if (this.configService.config.publishers) {
      query.where!.push({ s: "?iri", p: "dct:publisher", o: "?publisher" });
      query.filter!.push(`?publisher IN(${this.configService.config.publishers.map(item => "<" + item + ">").join(", ")})`)
    }

    return query;
  }

  async findDatasets(options: DatasetQueryOptions) {

    const query = this.datasetQuery(options.filter);
    const stems = options.filter.search ? searchStems(options.filter.search) : [];

    let datasetsQuery = {
      ...query,
      select: ["?iri", "?title", "?description"],
      limit: options.limit,
      offset: options.offset,
      group: "?iri ?title ?description"
    };

    let countQuery = {
      ...query,
      select: ["COUNT(DISTINCT ?iri) AS ?count"]
    };

    if (options.order) {
      const title = this.configService.config.ordering === "arq_collation"
        ? `<http://jena.apache.org/ARQ/function#collation>('${this.lang}', ?title)`
        : "?title";
      datasetsQuery.order = options.order === "title-desc" ? `DESC(${title})` : `ASC(${title})`;
    }

    // Searching: datasets with all the words in the title first (as in the portal's search)
    if (stems.length) {
      datasetsQuery.order = `DESC(${searchCondition(stems, ["?title"])})` + (datasetsQuery.order ? " " + datasetsQuery.order : "");
    }

    // The count of the other view, for its switch button
    const otherView: DatasetView | undefined = options.filter.view === "series" ? "datasets" : options.filter.view === "datasets" ? "series" : undefined;
    const otherCountQuery = otherView
      ? { ...this.datasetQuery({ ...options.filter, view: otherView }), select: ["COUNT(DISTINCT ?iri) AS ?count"] }
      : null;
    const countOf = (def: QueryDefinition) => this.sparql.query<{ count: string }>(buildQuery(def)).then(result => Number(result[0]?.count ?? 0));

    const [found, count, otherCount] = await Promise.all([
      this.sparql.query<Pick<Dataset, "iri" | "title" | "description">>(buildQuery(datasetsQuery)),
      countOf(countQuery),
      otherCountQuery ? countOf(otherCountQuery) : Promise.resolve(null),
    ]);
    const viewCounts: Partial<Record<DatasetView, number>> = {};
    if (options.filter.view) viewCounts[options.filter.view] = count;
    if (otherView && otherCount !== null) viewCounts[otherView] = otherCount;

    // What the cards show: formats, series, parent (one query for the whole page)
    const cards = await this.getDatasetCards(found.map(dataset => dataset.iri));
    const datasets: DatasetListItem[] = found.map(dataset => ({
      ...dataset,
      formats: [],
      parts: 0,
      ...cards.get(dataset.iri),
    }));

    return { count, viewCounts, datasets };
  }

  /** Formats (a series: of its parts), parent title and number of parts of the given datasets */
  async getDatasetCards(iris: string[]): Promise<Map<string, Pick<DatasetListItem, "formats" | "parentTitle" | "parts">>> {
    if (!iris.length) return new Map();

    const query = `${this.createPrefixes(["dct", "dcat"])}
      SELECT ?iri (GROUP_CONCAT(DISTINCT STRAFTER(STR(?format), "file-type/"); separator=" ") AS ?formats)
        (SAMPLE(?parentTitle) AS ?parent) (COUNT(DISTINCT ?part) AS ?parts)
      WHERE {
        VALUES ?iri { ${iris.map(iri => `<${iri}>`).join(" ")} }
        OPTIONAL { ?iri ${FORMAT_PATH} ?format }
        OPTIONAL { ?iri dct:isPartOf/dct:title ?parentTitle FILTER(LANG(?parentTitle) = '${this.lang}') }
        OPTIONAL { ?part dct:isPartOf ?iri }
      }
      GROUP BY ?iri`;

    // Datasets with a data service (API), of their own or (a series) of a part. A separate query:
    // in the one above it would multiply the rows of large series (seconds instead of 0.1 s).
    const apiQuery = `${this.createPrefixes(["dct", "dcat"])}
      SELECT DISTINCT ?iri
      WHERE {
        VALUES ?iri { ${iris.map(iri => `<${iri}>`).join(" ")} }
        ?iri (^dct:isPartOf)*/dcat:distribution/dcat:accessService ?service
      }`;

    const [rows, withApi] = await Promise.all([
      this.sparql.query<{ iri: string, formats?: string, parent?: string, parts: string }>(query),
      this.sparql.query<{ iri: string }>(apiQuery).then(rows => new Set(rows.map(row => row.iri))),
    ]);
    return new Map(rows.map(row => [row.iri, {
      // "API" is shown as a format tag (lib/formats.ts)
      formats: [...(row.formats || "").split(" ").filter(Boolean), ...(withApi.has(row.iri) ? ["API"] : [])],
      parentTitle: row.parent || undefined,
      parts: Number(row.parts) || 0,
    }]));
  }

  /**
   * Series (datasets with parts, at any depth) matching the search and filters, for the block
   * "Odpovídající soubory" of the view "datasets", which has no series. Up to limit, by title.
   */
  async findSeries(filter: DatasetFilter, limit = 100): Promise<{ count: number, series: SeriesItem[] }> {
    const query = this.datasetQuery({ ...filter, view: undefined });
    query.filter!.push({ condition: "EXISTS { ?seriesPart dct:isPartOf ?iri }" });

    const title = this.configService.config.ordering === "arq_collation"
      ? `<http://jena.apache.org/ARQ/function#collation>('${this.lang}', ?title)`
      : "?title";
    const listQuery = { ...query, select: ["?iri", "?title"], group: "?iri ?title", order: `ASC(${title})`, limit };
    const countQuery = { ...query, select: ["COUNT(DISTINCT ?iri) AS ?count"] };

    const [found, count] = await Promise.all([
      this.sparql.query<{ iri: string, title: string }>(buildQuery(listQuery)),
      this.sparql.query<{ count: string }>(buildQuery(countQuery)).then(rows => Number(rows[0]?.count ?? 0)),
    ]);
    const cards = await this.getDatasetCards(found.map(item => item.iri));
    return {
      count,
      series: found.map(item => ({ iri: item.iri, title: item.title, parentTitle: cards.get(item.iri)?.parentTitle, parts: cards.get(item.iri)?.parts ?? 0 })),
    };
  }

  /** Live counts of the filter values for the current filter (four queries in parallel) */
  async getFacetCounts(filter: DatasetFilter): Promise<FacetCounts> {
    const paths: Record<FacetKey, string> = { themes: "dcat:theme", publishers: "dct:publisher", formats: FORMAT_PATH };

    const facetCounts = (Object.keys(paths) as FacetKey[]).map(key => {
      const query = this.datasetQuery(filter, key);
      query.where!.push({ s: "?iri", p: paths[key], o: "?value" });
      const def = { ...query, select: ["?value", "COUNT(DISTINCT ?iri) AS ?count"], group: "?value" };
      return this.sparql.query<{ value: string, count: string }>(buildQuery(def))
        .then(rows => new Map(rows.map(row => [row.value, Number(row.count)])));
    });

    // "API (datová služba)" in the formats group: datasets with a data service
    const apiQuery = this.datasetQuery(filter, "formats");
    apiQuery.filter!.push({ condition: `EXISTS { ?iri ${SERVICE_PATH} ?formatsService }` });
    const apiCount = this.sparql.query<{ count: string }>(buildQuery({ ...apiQuery, select: ["COUNT(DISTINCT ?iri) AS ?count"] }))
      .then(rows => Number(rows[0]?.count ?? 0));

    const [[themes, publishers, formats], api] = await Promise.all([Promise.all(facetCounts), apiCount]);
    formats.set(API_FORMAT, api);

    return { themes, publishers, formats };
  }

  async getDocumentType(iri: string): Promise<string | undefined> {
    const query = `SELECT ?type WHERE { <${iri}> a ?type . }`;
    return this.sparql.query<{ type: string }>(query).then(data => data[0]?.type);
  }

  async findDocumentsByIdentifier(identifier: string) {
    const query = `${this.createPrefixes(["dct"])}
      SELECT ?iri ?type
      WHERE { ?iri a ?type ; dct:identifier <${identifier}> . }`

    return this.sparql.query<{ iri: string, type: string }>(query);
  }

  async findDatasetByDistribution(iri: string) {
    const query = `${this.createPrefixes(["dcat"])}
      SELECT ?iri
      WHERE { ?iri dcat:distribution <${iri}> . }`;

    return this.sparql.query<{ iri: string }>(query);
  }

  async findChildDatasets(parentIri: string) {
    const query = `${this.createPrefixes()}
      SELECT ?iri ?title ?description
      WHERE {
        ?iri dct:isPartOf <${parentIri}> .
        ?iri dct:title ?title .
        OPTIONAL { ?iri dct:description ?description . FILTER (LANG(?description) = '${this.lang}') }
        FILTER (LANG(?title) = '${this.lang}') .
      }`

    return this.sparql.query<{ iri: string, title: string, description: string }>(query);
  }

  async getDatasetParent(iri: string): Promise<Pick<Dataset, "iri" | "title">> {
    const query = `${this.createPrefixes(["dct"])}
    SELECT ?iri ?title
    WHERE {
      <${iri}> dct:isPartOf ?iri .
      ?iri dct:title ?title .
      FILTER(LANG(?title) = '${this.lang}') .
    }`

    return this.sparql.query<{ iri: string, title: string }>(query).then(results => results[0]);

  }

  async getDataset(iri: string) {

    const datasetQuery = `${this.createPrefixes(["dct", "foaf", "rpp", "skos", "dcat"])}
      SELECT ?title ?description ?publisher ?publisherIri ?documentation ?accrualPeriodicity ?temporalFrom ?temporalTo ?temporalResolution ?contactPoint ?conformsTo
        (GROUP_CONCAT(DISTINCT STR(?euroVoc); separator=" ") AS ?koncept_eurovoc)
      WHERE {
        <${iri}> dct:title ?title .
        FILTER(LANG(?title) = '${this.lang}') .

        OPTIONAL { <${iri}> dct:description ?description . FILTER(LANG(?description) = '${this.lang}') }       
        OPTIONAL { <${iri}> foaf:page ?documentation . }
        OPTIONAL { 
          <${iri}> dct:publisher ?publisherIri .
          ?publisherIri foaf:name|rpp:má-název-orgánu-veřejné-moci ?publisher .
          FILTER(LANG(?publisher) = '${this.lang}') .
        }
        OPTIONAL { 
          <${iri}> dct:accrualPeriodicity ?accrualPeriodicityIri .
          ?accrualPeriodicityIri skos:prefLabel ?accrualPeriodicity .
          FILTER(LANG(?accrualPeriodicity) = '${this.lang}')
        }
        OPTIONAL { <${iri}> dct:temporal [ dcat:startDate ?temporalFrom ; dcat:endDate ?temporalTo ] . }
        OPTIONAL { <${iri}> dcat:temporalResolution ?temporalResolution . }
        OPTIONAL { <${iri}> dcat:contactPoint ?contactPoint . }
        OPTIONAL { <${iri}> dct:conformsTo ?conformsTo . }
        OPTIONAL { <${iri}> dcat:theme ?euroVoc FILTER(STRSTARTS(STR(?euroVoc), "http://eurovoc.europa.eu/")) }
      }
      GROUP BY ?title ?description ?publisher ?publisherIri ?documentation ?accrualPeriodicity ?temporalFrom ?temporalTo ?temporalResolution ?contactPoint ?conformsTo`;

    const dataset = await this.sparql.query<{
      "title": string,
      "description": string,
      "isPartOf": string,
      "publisher": string,
      "publisherIri": string,
      "documentation": string,
      "accrualPeriodicity": string,
      "temporalFrom": string,
      "temporalTo": string,
      "temporalResolution": string,
      "spatial": string,
      "conformsTo": string,
      "koncept_euroVoc": string,
    }>(datasetQuery).then(results => results[0]);

    const keywordsQuery = `${this.createPrefixes(["dcat"])}
      SELECT ?keyword
      WHERE {
        <${iri}> dcat:keyword ?keyword
        FILTER ( LANG(?keyword) = '${this.lang}' )
      }`;
    const keywords = await this.sparql.query<{ keyword: string }>(keywordsQuery).then(results => results.map(result => result.keyword));

    const themesQuery = `${this.createPrefixes(["skos", "dcat"])}
      SELECT ?iri ?title
      WHERE {
        <${iri}> dcat:theme ?iri .
        ?iri skos:prefLabel ?title .
        ${this.configService.config.themesPrefix ? `FILTER ( strstarts(str(?iri), '${this.configService.config.themesPrefix}') )` : ""}
        FILTER ( LANG(?title) = '${this.lang}' )
      }`;
    const themes = await this.sparql.query<{ iri: string, title: string }>(themesQuery);

    const distributionsQuery = `${this.createPrefixes(["dcat"])}
      SELECT ?distributionIri
      WHERE {
        <${iri}> dcat:distribution ?distributionIri .
        FILTER (!isBlank(?distributionIri))
      }`;
    const distributions = await this.sparql.query<{ distributionIri: string }>(distributionsQuery).then(results => results.map(result => result.distributionIri));

    const spatialQuery = `${this.createPrefixes(["dct"])} SELECT ?spatial WHERE { <${iri}> dct:spatial ?spatial . }`;
    const spatial = await this.sparql.query<{ spatial: string }>(spatialQuery).then(results => results.map(result => result.spatial));

    return {
      iri,
      ...dataset,
      accrualPeriodicity: periodicityLabel(dataset.accrualPeriodicity),
      keywords,
      themes,
      distributions,
      spatial,
    };
  }

  async getDistribution(iri: string) {

    const query = `${this.createPrefixes(["dct", "dcat", "skos"])}
      SELECT ?name ?format ?formatIri (STRAFTER(STR(?formatIri), "file-type/") AS ?formatCode) ?mediaType ?downloadUrl ?accessUrl ?compressFormat ?packageFormat ?accessService ?conformsTo
      WHERE {       
        OPTIONAL {
          <${iri}> dct:title ?title .
          FILTER(LANG(?title) = 'en') .
        }
        OPTIONAL {
          <${iri}> dct:format ?formatIri .
          ?formatIri skos:prefLabel ?format .
          FILTER(LANG(?format) = 'en') .
        }
        OPTIONAL { <${iri}> dcat:mediaType ?mediaType . }
        OPTIONAL { <${iri}> dcat:downloadURL ?downloadUrl . }
        OPTIONAL { <${iri}> dcat:accessURL ?accessUrl . }
        OPTIONAL { <${iri}> dcat:compressFormat ?compressFormat . }
        OPTIONAL { <${iri}> dcat:packageFormat ?packageFormat . }
        OPTIONAL { <${iri}> dcat:accessService ?accessService . }
        OPTIONAL { <${iri}> dct:conformsTo ?conformsTo . }
      }
      LIMIT 1
      `;
    const metadata = await this.sparql.query<{
      "title"?: string,
      "format"?: string,
      "formatIri"?: string,
      "formatCode"?: string,
      "mediaType"?: string,
      "downloadUrl"?: string,
      "accessUrl"?: string,
      "compressFormat"?: string,
      "packageFormat"?: string,
      "accessService"?: string,
      "conformsTo"?: string,
    }>(query).then(results => results[0]);

    return {
      iri,
      title: metadata.title,
      format: metadata.format,
      formatIri: metadata.formatIri,
      formatCode: metadata.formatCode || undefined,
      mediaType: metadata.mediaType?.replace(Prefix.iana, ""),
      downloadUrl: metadata.downloadUrl,
      accessUrl: metadata.accessUrl,
      compressFormat: metadata.compressFormat?.replace(Prefix.iana, ""),
      packageFormat: metadata.packageFormat?.replace(Prefix.iana, ""),
      accessService: metadata.accessService,
      conformsTo: metadata.conformsTo
    };
  }
  async getDistributionService(iri: string) {

    const query = `${this.createPrefixes(["dct", "dcat"])}
        SELECT ?title ?endpointURL ?endpointDescription
        WHERE {         
          OPTIONAL { <${iri}> dct:title ?title . FILTER(LANG(?title) = '${this.lang}') . }
          OPTIONAL { <${iri}> dcat:endpointURL ?endpointURL . }
          OPTIONAL { <${iri}> dcat:endpointDescription ?endpointDescription . }
        }
        LIMIT 1`;

    const result = await this.sparql.query<{
      "title"?: string;
      "endpointURL"?: string;
      "endpointDescription"?: string;
    }>(query).then(results => results[0]);

    return {
      iri,
      title: result.title,
      endpointURL: result.endpointURL,
      endpointDescription: result.endpointDescription,
    };

  }

  async getDistributionLicense(iri: string) {
    const query = `${this.createPrefixes(["pu"])}
      SELECT ?o1 ?o2 ?o3 ?o4
      WHERE {       
        OPTIONAL { <${iri}> pu:specifikace [ pu:autorské-dílo ?o1 ] . }
        OPTIONAL { <${iri}> pu:specifikace [ pu:databáze-jako-autorské-dílo ?o2 ] . }
        OPTIONAL { <${iri}> pu:specifikace [ pu:databáze-chráněná-zvláštními-právy ?o3 ] . }
        OPTIONAL { <${iri}> pu:specifikace [ pu:osobní-údaje ?o4 ] . }
      }`;
    const result = await this.sparql.query<{
      "o1"?: string,
      "o2"?: string,
      "o3"?: string,
      "o4"?: string,
    }>(query).then(results => results[0]);

    return {
      "autorské-dílo": result.o1,
      "databáze-jako-autorské-dílo": result.o2,
      "databáze-chráněná-zvláštními-právy": result.o3,
      "osobní-údaje": result.o4,
    };
  }

  async getDocument(iri: string, type?: string) {
    const datasetQuery = `${this.createPrefixes()}
        SELECT ?field ?value
        WHERE {
          <${iri}>${type ? ` a ${type} ; ` : ""}?field ?value .
        }`;

    const datasetFieldsResult = await this.sparql.rawQuery<DocumentFields>(datasetQuery);

    if (!datasetFieldsResult.results.bindings.length) {
      throw new HttpErrorResponse({ error: "No fields for document iri", status: 404, statusText: "Not Found", url: this.configService.config.endpoint });
    }

    return datasetFieldsResult.results.bindings.reduce((acc, doc) => {

      let value = doc.value.value;
      let field = doc.field.value;
      let lang = doc.value["xml:lang"];

      if (doc.field.type === "uri") Object.entries(Prefix).forEach(([prefix, uri]) => field = field.replace(uri, prefix + ":"));
      if (doc.value.type === "uri" && typeof value === "string") Object.entries(Prefix).forEach(([prefix, uri]) => value = value.replace(uri, prefix + ":"));

      if (lang) {
        if (!acc[field]) acc[field] = {};
        if (!acc[field][lang]) acc[field][lang] = [];
        acc[field][lang].push(value);
      }
      else {
        if (!acc[field]) acc[field] = [];
        acc[field].push(value);
      }
      return acc;

    }, {} as any);
  }


  async getPublishers() {

    const query = `${this.createPrefixes(["foaf", "rpp", "dcat", "dct"])}
      SELECT ?iri (SAMPLE(?labels) AS ?label) (COUNT(DISTINCT ?datasetIri) as ?count)
      WHERE {
        ?datasetIri a dcat:Dataset ;
          dct:publisher ?iri .
        ?iri foaf:name|rpp:má-název-orgánu-veřejné-moci ?labels .
        FILTER(LANG(?labels) = '${this.lang}')
        ${this.createPublisherFilter("?datasetIri")}
      }
      GROUP BY ?iri
      ORDER BY DESC(?count)`;

    return this.sparql.query<{ iri: string, label: string, count: string }>(query);

  }

  async getThemes() {

    const themesPrefix = this.configService.config.themesPrefix;

    const query = `${this.createPrefixes()}
      SELECT ?iri (SAMPLE(?prefLabel) AS ?label) (COUNT(DISTINCT ?datasetIri) as ?count)
      WHERE {
        ?datasetIri a dcat:Dataset ; dcat:theme ?iri .
        ?iri skos:prefLabel ?prefLabel .
        FILTER(LANG(?prefLabel) = 'cs')       
        ${themesPrefix ? `FILTER ( strstarts(str(?iri), '${themesPrefix}') )` : ""}
        ${this.createPublisherFilter("?datasetIri")}
      }
      GROUP BY ?iri
      ORDER BY DESC(?count)`;

    return this.sparql.query<{ iri: string, label: string, count: string }>(query);

  }

  async getFormats() {
    const query = `${this.createPrefixes()}
      SELECT ?iri (SAMPLE(?prefLabel) AS ?label) (COUNT(DISTINCT ?datasetIri) as ?count)
      WHERE {
        ?datasetIri a dcat:Dataset ; dcat:distribution ?distributionIri .
        ?distributionIri dct:format ?iri .
        ?iri skos:prefLabel ?prefLabel .
        FILTER(LANG(?prefLabel) = 'en') .
        ${this.createPublisherFilter("?datasetIri")}
      }
      GROUP BY ?iri
      ORDER BY DESC(?count)`;


    return this.sparql.query<{ iri: string, label: string, count: string }>(query);

  }

  private createPublisherFilter(iri: string) {

    if (!this.configService.config.publishers) return "";

    return `
    ${iri} dct:publisher ?publisher .
      FILTER(?publisher IN(${this.configService.config.publishers.map(item => "<" + item + ">").join(", ")})) .
        `;
  }

  private createPrefixes(prefixes?: (keyof typeof Prefix)[]) {
    if (!prefixes) prefixes = <(keyof typeof Prefix)[]>Object.keys(Prefix);

    return prefixes.map(name => `PREFIX ${name}: <${Prefix[name]}>`).join("\n");
  }


}
