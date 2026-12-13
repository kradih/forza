import { Component, computed, inject, input, model, output } from '@angular/core';
import { I18n } from './i18n';
import type { PainEntry } from './model';
import { Icon } from './ui';

@Component({
  selector: 'rating-scale',
  template: `
    @let ui = i18n.text();
    <div class="rating" role="group" [attr.aria-label]="pain() ? ui.painScore : ui.effort">
      @for (n of numbers(); track n) {
        <button
          type="button"
          [attr.aria-pressed]="value() === n"
          (click)="value.set(value() === n ? null : n)"
        >
          {{ n }}
        </button>
      }
    </div>
    <div class="between">
      <small>{{ pain() ? ui.noPain : ui.easy }}</small>
      <small>{{ pain() ? ui.worstPain : ui.maxEffort }}</small>
    </div>
  `,
})
export class RatingScale {
  readonly i18n = inject(I18n);
  readonly pain = input(false);
  readonly value = model<number | null>(null);
  readonly numbers = computed(() => Array.from({ length: 11 }, (_, i) => i).slice(this.pain() ? 0 : 1));
}

@Component({
  selector: 'pain-list',
  imports: [Icon],
  template: `
    @let ui = i18n.text();
    @for (p of entries(); track p.id) {
      <button class="pain-entry" (click)="edit.emit(p)">
        <span class="pain-value">{{ p.score }}<small>/10</small></span>
        <span>
          <b>{{ ui[p.area] }}{{ p.side ? ' · ' + ui[p.side] : '' }}</b>
          <small
            >{{ i18n.date(p.at) }} · {{ i18n.clock(p.at)
            }}{{ p.injury ? ' · ' + ui.possibleInjury : '' }}</small
          >
          @if (p.notes) {
            <span class="user-notes">{{ p.notes }}</span>
          }
        </span>
        <ui-icon name="edit" [size]="16" />
      </button>
    }
  `,
})
export class PainList {
  readonly i18n = inject(I18n);
  readonly entries = input.required<PainEntry[]>();
  readonly edit = output<PainEntry>();
}
