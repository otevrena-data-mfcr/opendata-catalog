import { Component } from '@angular/core';
import { PageHeaderService } from 'app/services/page-header.service';

@Component({
    selector: 'app-not-found',
    templateUrl: './not-found.component.html',
    styleUrls: ['./not-found.component.scss'],
    standalone: false
})
export class NotFoundComponent {

  constructor(pageHeader: PageHeaderService) {
    pageHeader.set({
      title: "Stránka nebyla nalezena",
      perex: "Litujeme, ale požadovaná adresa nebyla v katalogu otevřených dat nalezena.",
      breadcrumbs: [{ title: "Stránka nebyla nalezena" }],
    });
  }

}
