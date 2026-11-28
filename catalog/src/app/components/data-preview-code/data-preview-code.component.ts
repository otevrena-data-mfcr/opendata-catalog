import { firstValueFrom } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnChanges, OnInit } from '@angular/core';
import { ConfigService } from 'app/services/config.service';

@Component({
    selector: 'app-data-preview-code',
    templateUrl: './data-preview-code.component.html',
    styleUrls: ['./data-preview-code.component.scss'],
    standalone: false
})
export class DataPreviewCodeComponent implements OnInit, OnChanges {

  @Input()
  url?: string;

  @Input()
  mime: string = "text/plain";

  data?: string;

  state: "loading" | "ok" | "error" = "loading";

  constructor(
    private http: HttpClient,
    private configService:ConfigService
  ) { }

  ngOnInit(): void {
  }

  ngOnChanges() {
    if (this.url) {
      this.load(this.url)
    }
    else {
      this.data = undefined;
    }
  }

  /** The first 2 kB of the file (Range), through the CORS gateway if set */
  async load(url: string) {
    const requested = url;
    this.data = undefined;
    this.state = "loading";

    const headers = {
      'Cache-Control': 'no-cache, no-store, must-revalidate, post-check=0, pre-check=0',
      'Pragma': 'no-cache',
      'Expires': '0',
      "Range": `bytes=0-2048`
    };

    // The same gateway URL as for the file's headers (distribution-file.component)
    if (this.configService.config.corsGateway) url = this.configService.config.corsGateway + url.replace("//", "/");

    try {
      const data = await firstValueFrom(this.http.get(url, { headers, responseType: "text" }));
      if (requested !== this.url) return;
      this.data = data;
      this.state = "ok";
    }
    catch (err) {
      if (requested !== this.url) return;
      console.error("Opendata Catalog: loading the data preview failed", err);
      this.state = "error";
    }
  }

}
