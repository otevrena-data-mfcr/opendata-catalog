import { Component, Input } from '@angular/core';
import { IconName } from '../icon/icons';

export type MessageType = "info" | "success" | "warning" | "error" | "neutral";

/**
 * Message after gov-message of the gov.cz design system 4.7 (variant "subtle"), the same as the
 * portal's message component (opendata-portal/_sass/components/message.scss): a light background,
 * a 4 px stripe at the start and an icon in the status color.
 *
 *   <app-message type="warning" role="alert">Datové sady se nepodařilo načíst.</app-message>
 *   <app-message loading role="status">Načítáme…</app-message>   spinner instead of the icon
 *
 * Set role on the element: "status" for loading, "alert" for errors that appear after an action.
 */
@Component({
    selector: 'app-message',
    templateUrl: './message.component.html',
    styleUrls: ['./message.component.scss'],
    standalone: false
})
export class MessageComponent {

  @Input() type: MessageType = "info";

  /** Shows the gov.cz spinner instead of the icon (the message is then always "info") */
  @Input() set loading(value: boolean | string) { this.isLoading = value !== false && value !== "false"; }

  isLoading = false;

  get variant(): MessageType { return this.isLoading ? "info" : this.type; }

  /** Icons as in gov-message */
  get icon(): IconName {
    if (this.isLoading) return "loader";
    switch (this.type) {
      case "success": return "check-circle-fill";
      case "warning": return "exclamation-triangle-fill";
      case "error": return "exclamation-lg";
      default: return "info-circle";
    }
  }
}
