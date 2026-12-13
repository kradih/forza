import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from './i18n';
import { Icon } from './ui';
import { PainList } from './feedback';
import { bodyAreas, type PainEntry } from './model';
import { periods, progress, type Period } from './progress';
import { Journal } from './journal';

const metrics = ['sessions', 'volume', 'averageEffort', 'averagePain'] as const;

@Component({
  selector: 'workout-statistics',
  imports: [FormsModule, Icon, PainList],
  templateUrl: './statistics.html',
  styleUrl: './statistics.css',
})
export class Statistics {
  private readonly db = inject(Journal);
  readonly i18n = inject(I18n);
  readonly today = input.required<string>();
  readonly editPain = output<PainEntry>();
  readonly addPain = output<void>();
  readonly periods = periods;
  readonly period = signal<Period>('weeks8');
  readonly page = signal(0);
  readonly selected = signal<number | null>(null);
  readonly areas = bodyAreas;
  readonly area = signal<PainEntry['area'] | null>(null);
  readonly report = computed(() => {
    const area = this.area();
    const pain = area ? this.db.pain().filter((p) => p.area === area) : this.db.pain();
    return progress(
      this.db.sessions(),
      pain,
      this.period(),
      new Date(this.today() + 'T12:00:00').getTime(),
      this.page(),
    );
  });

  readonly charts = computed(() => {
    const report = this.report();
    const locale = this.i18n.locale();
    const month = this.period() === 'months6';
    const tick = new Intl.DateTimeFormat(
      locale,
      month ? { month: 'short' } : { day: 'numeric', month: 'numeric' },
    );
    const date = this.i18n.date;
    return metrics.map((key) => {
      const rating = key === 'averageEffort' || key === 'averagePain';
      const max = rating ? 10 : Math.max(1, ...report.buckets.map((b) => b[key] ?? 0));
      const format = (value: number | null) =>
        value === null ? '—' : this.i18n.num(value) + (rating ? '/10' : key === 'volume' ? ' kg' : '');
      const bars = report.buckets.map((b) => {
        const label = this.period() === 'days7' ? date(b.from) : date(b.from) + ' – ' + date(b.until - 1);
        return {
          tick: tick.format(b.from),
          label,
          value: format(b[key]),
          height: b[key] === null ? null : (100 * b[key]!) / max,
        };
      });
      return { key, total: format(report[key]), bars };
    });
  });
  changePeriod(period: Period, page: number) {
    this.selected.set(null);
    this.period.set(period);
    this.page.set(page);
  }
}
