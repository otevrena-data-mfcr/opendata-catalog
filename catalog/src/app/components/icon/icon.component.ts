import { Component, Input } from '@angular/core';
import { IconName, ICONS } from './icons';

/**
 * Icon from gov-icons 4.7 (icons.ts), in the current text color, 1em by default; size it with
 * width / height on the element. Decorative: hidden from screen readers, so an icon-only button
 * needs an aria-label.
 *
 *   <app-icon name="arrow-repeat"></app-icon>
 */
@Component({
    selector: 'app-icon',
    template: `<svg [attr.viewBox]="icon.viewBox" fill="currentColor" focusable="false"><path [attr.d]="icon.path"></path></svg>`,
    styles: [`
    :host { display: inline-flex; flex: none; width: 1em; height: 1em; }
    svg { width: 100%; height: 100%; }
  `],
    host: { "aria-hidden": "true" },
    standalone: false
})
export class IconComponent {

  @Input() name!: IconName;

  get icon() { return ICONS[this.name]; }
}
