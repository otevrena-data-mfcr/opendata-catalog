import { Component, EventEmitter, Input, Output } from '@angular/core';
import { fold } from 'app/lib/search';
import { FacetKey } from 'app/services/catalog.service';

export interface FacetOption {
  value: string;
  label: string;
  /** Live count; null while unknown */
  count: number | null;
  checked: boolean;
}

export interface Facet {
  key: FacetKey;
  label: string;
  options: FacetOption[];
  /** Shows a field to find an option (Téma) */
  searchLabel?: string;
  noMatchText?: string;
}

/** Options shown before "Zobrazit více" (design: Katalog.dc.html) */
const VISIBLE_OPTIONS = 5;

/**
 * Filter panel of the dataset list (design: proposal/design/navrh/Katalog.dc.html): groups of
 * checkboxes with live counts; any value within a group, all groups together. Groups can be
 * collapsed, long groups show 5 options and "Zobrazit více", Téma has a field to find an option.
 * Options with no dataset (count 0) are disabled unless checked.
 */
@Component({
  selector: 'app-filter-panel',
  templateUrl: './filter-panel.component.html',
  styleUrls: ['./filter-panel.component.scss'],
  standalone: false
})
export class FilterPanelComponent {

  @Input() facets: Facet[] = [];

  /** Datasets for the current filters, for the mobile button "Zobrazit N datových sad" */
  @Input() total: number | null = null;
  @Input() totalLabel = "";

  @Output() toggle = new EventEmitter<{ key: FacetKey, value: string }>();
  @Output() clear = new EventEmitter<void>();
  /** Mobile: the button at the bottom closes the panel */
  @Output() close = new EventEmitter<void>();

  closed = new Set<FacetKey>();
  expanded = new Set<FacetKey>();
  terms: Partial<Record<FacetKey, string>> = {};

  get selectedCount() {
    return this.facets.reduce((n, facet) => n + this.selected(facet), 0);
  }

  selected(facet: Facet) {
    return facet.options.filter(option => option.checked).length;
  }

  /** Options to show: matching the find field, else the first 5 unless expanded */
  visible(facet: Facet): FacetOption[] {
    const term = fold(this.terms[facet.key] || "").trim();
    if (term) return facet.options.filter(option => fold(option.label).includes(term));
    return this.expanded.has(facet.key) ? facet.options : facet.options.slice(0, VISIBLE_OPTIONS);
  }

  canExpand(facet: Facet) {
    return !this.terms[facet.key]?.trim() && facet.options.length > VISIBLE_OPTIONS;
  }

  hiddenCount(facet: Facet) {
    return facet.options.length - VISIBLE_OPTIONS;
  }

  disabled(option: FacetOption) {
    return option.count === 0 && !option.checked;
  }

  switchSet(set: Set<FacetKey>, key: FacetKey) {
    if (set.has(key)) set.delete(key); else set.add(key);
  }
}
