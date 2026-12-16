import { Component, Input } from '@angular/core';
import { FormatTag, formatTags } from 'app/lib/formats';
import { DatasetListItem } from 'app/services/catalog.service';

/**
 * Card of one dataset in the list (design: proposal/design/navrh/Katalog.dc.html, the same as the
 * dataset cards of the portal's search): fixed height, so the list doesn't jump; title on one
 * line, description on two, "Součást: …" for a part of a series, format tags and an arrow.
 * A series has the label "Soubor N datových sad" and the formats of its parts.
 *
 * variant="part": a part of a series on the series' page (design: Nadrazena.dc.html): no "Součást";
 * a part that is a series itself has the label "Obsahuje další datové sady". Format tags as in the
 * list (the design has none here, but parts of MONITOR series often share a title and differ only
 * in format; a series shows the formats of its parts, for consistency with the list).
 */
@Component({
  selector: 'app-dataset-result',
  templateUrl: './dataset-result.component.html',
  styleUrls: ['./dataset-result.component.scss'],
  standalone: false
})
export class DatasetResultComponent {

  @Input({ required: true }) set dataset(value: DatasetListItem) {
    this.item = value;
    this.tags = formatTags(value.formats);
  }

  @Input() variant: "list" | "part" = "list";

  item!: DatasetListItem;
  tags: FormatTag[] = [];

  get isSeries() { return this.item.parts > 0; }

  /** "Soubor 1 datové sady", "Soubor 3 datových sad" (genitive: "soubor … datových sad") */
  get seriesLabel() {
    if (this.variant === "part") return "Obsahuje další datové sady";
    return `Soubor ${this.item.parts} ${this.item.parts === 1 ? "datové sady" : "datových sad"}`;
  }
}
