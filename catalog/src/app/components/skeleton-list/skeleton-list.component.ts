import { Component, Input } from '@angular/core';

/**
 * Card-shaped placeholders while data loads, after gov-skeleton of the gov.cz design system 4.7,
 * the same as the portal's .skeleton-card (opendata-portal/_sass/components/loading.scss).
 * Hidden from screen readers: pair it with an <app-message loading role="status"> that says
 * what is happening.
 *
 *   <app-skeleton-list [count]="3"></app-skeleton-list>
 */
@Component({
    selector: 'app-skeleton-list',
    templateUrl: './skeleton-list.component.html',
    styleUrls: ['./skeleton-list.component.scss'],
    host: { "aria-hidden": "true" },
    standalone: false
})
export class SkeletonListComponent {

  @Input() set count(value: number) { this.items = Array.from({ length: value }, (_, i) => i); }

  items: number[] = [0, 1, 2];

  /** Title widths vary like in the portal, so the placeholders don't look like a pattern */
  titleWidths = ["70%", "55%", "62%"];
}
