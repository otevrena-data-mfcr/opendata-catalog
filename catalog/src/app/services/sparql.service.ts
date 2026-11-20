import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { timeout } from 'rxjs/operators';

import { ConfigService } from './config.service';

export interface SparqlResult<T extends { [key: string]: any }> {
  head: { link: string[]; vars: string[] };

  results: {
    distinct: boolean;
    ordered: boolean;
    bindings: {
      [K in keyof T]: {
        type: string;
        value: T[K];
        datatype?: string;
        'xml:lang'?: string;
      };
    }[];
  };
}

export interface DocumentFields {
  field: string;
  value: any;
}

/**
 * Requests to the SPARQL endpoint fail after this time, so a hanging endpoint doesn't leave the
 * catalog loading forever (the portal uses the same limit, PortalLoading.fetch).
 */
export const SPARQL_TIMEOUT_MS = 20000;

@Injectable({
  providedIn: 'root',
})
export class SparqlService {
  constructor(private configService: ConfigService, private http: HttpClient) {}

  async query<T>(query: string): Promise<T[]> {
    const response = await this.rawQuery<any>(query);

    return response.results.bindings.map((doc) => {
      return Object.entries(doc).reduce((acc, [key, value]) => {
        acc[key] = value.value;
        return acc;
      }, {} as any);
    });
  }

  rawQuery<T extends { [key: string]: any }>(query: string) {
    const headers = new HttpHeaders({
      Accept: 'application/sparql-results+json',
      'Content-Type': 'application/x-www-form-urlencoded',
    });

    const body = new HttpParams({
      fromObject: {
        query: query,
      },
    });

    return firstValueFrom(
      this.http
        .post<SparqlResult<T>>(this.configService.config.endpoint, body, { headers })
        .pipe(timeout(SPARQL_TIMEOUT_MS))
    );
  }
}
