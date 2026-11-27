import { Component, Input } from '@angular/core';
import { PageHeader } from 'app/services/page-header.service';

/**
 * The catalog's own page header, after the portal's (opendata-portal/_includes/page-header.html):
 * breadcrumbs ("Katalog datových sad" > parent datasets > current page), title (H1) and perex.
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
}
