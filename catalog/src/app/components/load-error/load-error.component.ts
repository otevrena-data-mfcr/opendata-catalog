import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ConfigService } from 'app/services/config.service';

/**
 * Warning when data couldn't be loaded, the same for the whole catalog: a gov-message "warning"
 * as on the portal ("… se teď nepodařilo načíst"), the contact e-mail from the attribute
 * contact-email (if set) and the button "Zkusit znovu".
 *
 *   <app-load-error what="Datové sady" (retry)="load()"></app-load-error>
 */
@Component({
  selector: 'app-load-error',
  templateUrl: './load-error.component.html',
  styleUrls: ['./load-error.component.scss'],
  standalone: false
})
export class LoadErrorComponent {

  /** Subject of the sentence: "Datové sady", "Datovou sadu", "Katalog datových sad" */
  @Input({ required: true }) what!: string;

  /** Adds "nebo se vraťte do katalogu datových sad" (a link to the list) */
  @Input() backLink = false;

  @Output() retry = new EventEmitter<void>();

  constructor(private config: ConfigService) { }

  get email() {
    return this.config.config?.contactEmail;
  }
}
