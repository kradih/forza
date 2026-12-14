import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catalog, type Exercise } from './catalog';
import { I18n } from './i18n';
import { Icon } from './ui';
import { PainList } from './feedback';
import { bodyAreas, type PainEntry } from './model';
import { periods, progress, type Period } from './progress';
import { Journal } from './journal';
import { Health } from './health';

type Metric = Exclude<keyof ReturnType<typeof progress>['buckets'][number], 'from' | 'until'>;

@Component({
  selector: 'workout-statistics',
  imports: [FormsModule, Icon, PainList],
  templateUrl: './statistics.html',
  styleUrl: './statistics.css',
})
export class Statistics {
  private readonly db = inject(Journal);
  private readonly health = inject(Health);
  readonly i18n = inject(I18n);
  readonly today = input.required<string>();
  readonly exercise = input<Exercise>();
  readonly filter = output<string>();
  readonly editPain = output<PainEntry>();
  readonly addPain = output<void>();
  readonly periods = periods;
  readonly period = signal<Period>('weeks8');
  readonly page = signal(0);
  readonly selected = signal<number | null>(null);
  readonly areas = bodyAreas;
  readonly area = signal<PainEntry['area'] | null>(null);
  readonly choices = computed(() => {
    const lang = this.i18n.language();
    const ui = this.i18n.text();
    const done = new Set<string>();
    for (const s of this.db.sessions()) {
      if (s.end === null) continue;
      for (const t of s.sets) if (!t.deleted) done.add(t.exercise);
    }
    const sorted = [...catalog].sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
    return [
      { label: ui.withHistory, items: sorted.filter((e) => done.has(e.id)) },
      { label: done.size ? ui.otherExercises : ui.exercises, items: sorted.filter((e) => !done.has(e.id)) },
    ].filter((group) => group.items.length);
  });
  readonly report = computed(() => {
    const area = this.area();
    const pain = area ? this.db.pain().filter((p) => p.area === area) : this.db.pain();
    return progress(
      this.db.sessions(),
      pain,
      this.period(),
      new Date(this.today() + 'T12:00:00').getTime(),
      this.page(),
      (s) => this.health.metrics(s, s.end!),
      this.exercise()?.id,
    );
  });
  readonly displayedWorkouts = computed(() => {
    const { workouts, buckets } = this.report();
    const focus = this.selected();
    if (focus === null) return workouts;
    const { from, until } = buckets[focus];
    return workouts.filter(({ session }) => session.start >= from && session.start < until);
  });

  readonly charts = computed(() => {
    const report = this.report();
    const exercise = this.exercise();
    const ui = this.i18n.text();
    const locale = this.i18n.locale();
    const month = this.period() === 'months6';
    const tick = new Intl.DateTimeFormat(
      locale,
      month ? { month: 'short' } : { day: 'numeric', month: 'numeric' },
    );
    const date = this.i18n.date;
    const charts: { key: Metric; title: string; unit: string; hint: string }[] = [];
    function add(key: Metric, title: string, unit = '', hint = '') {
      charts.push({ key, title, unit, hint });
    }
    if (!exercise) {
      add('sessions', ui.sessions, '', ui.setCount(report.sets));
      add('volume', ui.volume, ' kg');
      add('averageEffort', ui.averageEffort, '/10');
      add('averagePain', ui.averagePain, '/10');
      if (report.activeEnergy !== null) add('activeEnergy', ui.activeEnergy, ' kcal', ui.energyHint);
      if (report.averagePulse !== null) add('averagePulse', ui.averagePulse, ' ' + ui.bpm, ui.pulseHint);
    } else {
      const timed = exercise.unit === 'seconds';
      const unit = timed ? ' s' : '';
      const side = exercise.perSide ? (timed ? ui.secondsPerSide : ui.sideLabel) : '';
      if (exercise.weights) {
        add('maxWeight', ui.maxWeight, ' kg', ui.weightPerDumbbell);
        add('estimated', ui.estimated, ' kg', ui.oneRepMaxHint);
      }
      add('bestCount', timed ? ui.longestHold : ui.bestReps, unit, side);
      add('totalCount', timed ? ui.totalTime : ui.totalReps, unit, side);
      if (!exercise.weights && report.maxWeight) add('maxWeight', ui.maxLoad, ' kg');
      if (!timed && (exercise.weights || report.maxWeight)) {
        add('volume', ui.volume, ' kg', exercise.perSide ? ui.bothSides : '');
      }
      if (!exercise.weights) add('sets', ui.sets);
      add('sessions', ui.sessions, '', exercise.weights ? ui.setCount(report.sets) : '');
    }
    return charts.map(({ key, title, unit, hint }) => {
      const rating = key === 'averageEffort' || key === 'averagePain';
      const max = rating ? 10 : Math.max(1, ...report.buckets.map((b) => b[key] ?? 0));
      const format = (value: number | null) => (value === null ? '—' : this.i18n.num(value) + unit);
      const bars = report.buckets.map((b) => {
        const label = this.period() === 'days7' ? date(b.from) : date(b.from) + ' – ' + date(b.until - 1);
        const value = b[key];
        return {
          tick: tick.format(b.from),
          label,
          value: format(value),
          height: value === null ? null : (100 * value) / max,
        };
      });
      return { key, title, hint, total: format(report[key]), bars };
    });
  });
  ngOnChanges() {
    this.selected.set(null);
  }
  changePeriod(period: Period, page: number) {
    this.selected.set(null);
    this.period.set(period);
    this.page.set(page);
  }
}
