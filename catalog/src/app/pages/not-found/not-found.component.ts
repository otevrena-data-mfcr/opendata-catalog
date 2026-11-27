import { Component } from '@angular/core';
import { BreadcrumbsService } from 'app/services/breadcrumbs.service';

@Component({
    selector: 'app-not-found',
    templateUrl: './not-found.component.html',
    styleUrls: ['./not-found.component.scss'],
    standalone: false
})
export class NotFoundComponent {

  constructor(breadcrumbs: BreadcrumbsService) {
    breadcrumbs.set([{ title: "Stránka nebyla nalezena" }]);
  }

}
