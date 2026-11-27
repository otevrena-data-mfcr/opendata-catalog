import { Component, Input } from '@angular/core';
import { Crumb } from 'app/services/breadcrumbs.service';

/**
 * The catalog's own breadcrumbs, after the portal's (opendata-portal/_includes/breadcrumbs.html):
 * "Katalog datových sad" > parent datasets > current page. Shown unless the page sets
 * breadcrumbs="false" on <opendata-catalog> and shows the trail itself.
 */
@Component({
  selector: 'app-breadcrumbs',
  templateUrl: './breadcrumbs.component.html',
  styleUrls: ['./breadcrumbs.component.scss'],
  standalone: false
})
export class BreadcrumbsComponent {

  @Input() items: Crumb[] = [];
}
