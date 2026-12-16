
export interface Distribution {
  iri: string;
  title?: string;
  format?: string;
  formatIri?: string;
  /** Code of the EU file-type IRI (CSV, XLSX, JSON_LD…), for the format tag */
  formatCode?: string;
  mediaType?: string;
  downloadUrl?: string;
  accessUrl?: string;
  compressFormat?: string;
  packageFormat?: string;
  accessService?: string;
  conformsTo?: string;
}

export interface DistributionService {
  iri: string;
  title?: string;
  endpointURL?: string;
  endpointDescription?: string
}

export interface DistributionLicence {
  "autorské-dílo"?: string;
  "databáze-jako-autorské-dílo"?: string;
  "databáze-chráněná-zvláštními-právy"?: string;
  "osobní-údaje"?: string;
}