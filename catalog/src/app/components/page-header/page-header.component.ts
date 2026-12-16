import { Component, Input } from '@angular/core';
import { IconName } from 'app/components/icon/icons';
import { PageHeader, PageHeaderFact } from 'app/services/page-header.service';

const FACT_ICONS: Record<PageHeaderFact["kind"], IconName> = {
  frequency: "clock",
  files: "file-earmark-text",
  children: "folder2-open",
};

/**
 * The catalog's own page header, after the portal's (opendata-portal/_includes/page-header.html):
 * breadcrumbs ("Katalog datových sad" > parent datasets > current page), title (H1) and perex,
 * on a dataset's page "Součást", facts and the documentation / Průvodce daty (Detail.dc.html).
 * Shown unless the page sets page-header="false" on <opendata-catalog> and shows the header
 * itself, from the "page-header-change" event.
 */
@Component({
  selector: 'app-page-header',
  templateUrl: './page-header.component.html',
  styleUrls: ['./page-header.component.scss'],
  standalone: false
})
export class PageHeaderComponent {

  @Input({ required: true }) header!: PageHeader;

  readonly FACT_ICONS = FACT_ICONS;
}
