import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  type SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideDynamicIcon,
  LucideHeartPulse,
  LucideFlame,
  LucideUtensils,
  LucideScanBarcode,
  LucideScale,
  LucideChartColumn,
  LucideDumbbell,
  LucideHistory,
  LucideLayoutGrid,
  LucideTrophy,
  LucideCloud,
  LucideCloudCheck,
  LucideSettings,
  LucideCalendarDays,
  LucidePlus,
  LucidePlay,
  LucidePause,
  LucideRotateCcw,
  LucideLayers,
  LucideChevronLeft,
  LucideChevronRight,
  LucideChevronDown,
  LucideX,
  LucideCheck,
  LucideSearch,
  LucideClock3,
  LucideTimer,
  LucidePencil,
  LucideTrash2,
  LucideArrowLeft,
  LucideArrowUp,
  LucideFolder,
  LucideRefreshCw,
  LucideDownload,
  LucideUpload,
  LucideInfo,
  LucideMinus,
  LucideWeight,
  LucideListChecks,
  LucideRepeat2,
  LucideCircleAlert,
  LucideEllipsis,
  LucideArrowUpRight,
} from '@lucide/angular';
import { catalog, equipment, groups, matches, type Exercise } from './catalog';
import { I18n } from './i18n';
import { Journal } from './journal';
import { type Series } from './model';
import { RepeatStep } from './repeat-step';
import { Stopwatch } from './stopwatch';

const icons = {
  food: LucideUtensils,
  scan: LucideScanBarcode,
  scale: LucideScale,
  pain: LucideHeartPulse,
  flame: LucideFlame,
  chart: LucideChartColumn,
  dumbbell: LucideDumbbell,
  history: LucideHistory,
  grid: LucideLayoutGrid,
  trophy: LucideTrophy,
  cloud: LucideCloud,
  synced: LucideCloudCheck,
  settings: LucideSettings,
  calendar: LucideCalendarDays,
  plus: LucidePlus,
  play: LucidePlay,
  pause: LucidePause,
  reset: LucideRotateCcw,
  layers: LucideLayers,
  left: LucideChevronLeft,
  right: LucideChevronRight,
  down: LucideChevronDown,
  x: LucideX,
  check: LucideCheck,
  search: LucideSearch,
  clock: LucideClock3,
  timer: LucideTimer,
  edit: LucidePencil,
  trash: LucideTrash2,
  back: LucideArrowLeft,
  up: LucideArrowUp,
  folder: LucideFolder,
  refresh: LucideRefreshCw,
  download: LucideDownload,
  upload: LucideUpload,
  info: LucideInfo,
  minus: LucideMinus,
  weight: LucideWeight,
  list: LucideListChecks,
  repeat: LucideRepeat2,
  error: LucideCircleAlert,
  more: LucideEllipsis,
  arrow: LucideArrowUpRight,
};
@Component({
  selector: 'ui-icon',
  imports: [LucideDynamicIcon],
  template: '<svg [lucideIcon]="icons[name()]" [size]="size()" [strokeWidth]="1.9" />',
})
export class Icon {
  readonly icons = icons;
  name = input.required<keyof typeof icons>();
  size = input(20);
}

@Component({
  selector: 'exercise-list',
  imports: [FormsModule, Icon],
  template: `
    @let ui = i18n.text();
    <div class="search">
      <ui-icon name="search" /><input
        type="search"
        [placeholder]="ui.searchHint"
        [attr.aria-label]="ui.searchExercise"
        [(ngModel)]="query"
      />
    </div>
    <div class="chips">
      @for (g of groups; track g) {
        <button [class.selected]="group() === g" (click)="group.set(g)">{{ ui[g] }}</button>
      }
    </div>
    <div [class]="picker() ? 'choices' : 'library'">
      @for (e of found(); track e.id) {
        <button (click)="chosen.emit(e)" [disabled]="used().includes(e.id)">
          <img [src]="e.image" alt="" loading="lazy" />
          <span
            ><b>{{ e.name[i18n.language()] }}</b
            ><small>{{ ui[e.group] }} · {{ ui[equipment(e)] }}</small></span
          >
          @if (picker()) {
            <ui-icon [name]="used().includes(e.id) ? 'check' : 'plus'" />
          }
        </button>
      } @empty {
        <p class="empty">{{ ui.emptyFilters }}</p>
      }
    </div>
  `,
})
export class ExerciseList {
  readonly i18n = inject(I18n);
  readonly equipment = equipment;
  picker = input(false);
  used = input<string[]>([]);
  chosen = output<Exercise>();
  readonly groups = ['all', 'dumbbells', 'bodyweight', ...groups] as const;
  query = signal('');
  group = signal<(typeof this.groups)[number]>('all');
  found = computed(() =>
    catalog.filter((e) => {
      const g = this.group();
      return (
        (g === 'all' ||
          g === e.group ||
          (g === 'dumbbells' && e.weights) ||
          (g === 'bodyweight' && !e.weights)) &&
        matches(e, this.query())
      );
    }),
  );
}

export type Values = Pick<Series, 'kg' | 'reps' | 'rir'>;

@Component({
  selector: 'exercise-records',
  imports: [Icon],
  template: `
    @let ui = i18n.text();
    @let e = exercise();
    @if (phone && db.stats().records.get(e.id); as best) {
      <dl class="exercise-records" [attr.aria-label]="ui.personalRecords">
        <div>
          <dt>
            <ui-icon name="trophy" [size]="14" />{{ e.unit === 'seconds' ? ui.mostSeconds : ui.mostReps }}
          </dt>
          <dd>
            <b>{{ count(best.mostReps.reps) }}</b> · {{ weight(best.mostReps.kg) }}
          </dd>
        </div>
        @if (best.heaviest.kg > 0) {
          <div>
            <dt><ui-icon name="trophy" [size]="14" />{{ e.weights ? ui.maxWeight : ui.maxLoad }}</dt>
            <dd>
              <b>{{ weight(best.heaviest.kg) }}</b> · {{ count(best.heaviest.reps) }}
            </dd>
          </div>
        }
      </dl>
    }
  `,
})
export class ExerciseRecords {
  readonly exercise = input.required<Exercise>();
  readonly db = inject(Journal);
  readonly i18n = inject(I18n);
  // Use the short screen edge so rotating a phone keeps its records visible.
  readonly phone = matchMedia('(any-pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;

  count(n: number) {
    const ui = this.i18n.text();
    const e = this.exercise();
    if (e.unit === 'seconds') return n + ' ' + (e.perSide ? ui.sideSeconds : 's');
    return e.perSide ? n + ' ' + ui.repsPerSide.toLowerCase() : ui.repCount(n);
  }

  weight(kg: number) {
    if (!this.exercise().weights && !kg) return this.i18n.text().unweighted;
    return (this.exercise().weights ? '' : '+') + this.i18n.num(kg) + ' kg';
  }
}

@Component({
  selector: 'set-form',
  imports: [FormsModule, Icon, RepeatStep, ExerciseRecords],
  template: `
    @let ui = i18n.text();
    @let timed = exercise().unit === 'seconds';
    @let durationLabel = exercise().perSide ? ui.secondsPerSide : ui.seconds;
    <form (ngSubmit)="submit()" novalidate>
      <exercise-records [exercise]="exercise()" />
      @if (previous(); as p) {
        @if (!edit()) {
          <small class="previous"
            >{{ ui.lastSet }} · {{ i18n.setSummary(exercise(), p.kg, p.reps)
            }}{{ timed || p.rir === null ? '' : ' · RIR ' + p.rir }}</small
          >
        }
      }
      <div class="fields" [class.timed]="timed">
        <label
          >{{ exercise().weights ? ui.kgLabel : ui.addedWeight }}
          <span class="stepper">
            <button type="button" [attr.aria-label]="ui.lessWeight" (click)="step('kg', -0.5)">
              <ui-icon name="minus" [size]="16" />
            </button>
            <input
              autocomplete="off"
              name="kg"
              [attr.aria-label]="ui.weightLabel"
              inputmode="decimal"
              placeholder="0"
              [(ngModel)]="kg"
              (focus)="$any($event.target).select()"
            />
            <button type="button" [attr.aria-label]="ui.moreWeight" (repeatStep)="step('kg', 0.5)">
              <ui-icon name="plus" [size]="16" />
            </button>
          </span>
        </label>
        <label
          >{{ timed ? durationLabel : exercise().perSide ? ui.sideLabel : ui.repetitions }}
          <span class="stepper">
            <button
              type="button"
              [attr.aria-label]="timed ? ui.fewerSeconds : ui.fewerReps"
              [disabled]="!!stopwatch?.running"
              (click)="step('reps', -1)"
            >
              <ui-icon name="minus" [size]="16" />
            </button>
            <input
              name="reps"
              [attr.aria-label]="timed ? durationLabel : ui.repetitions"
              inputmode="numeric"
              placeholder="—"
              [disabled]="!!stopwatch?.running"
              [ngModel]="stopwatch?.active ? stopwatch!.seconds() : reps"
              (ngModelChange)="manualCount($event)"
              (focus)="$any($event.target).select()"
            />
            <button
              type="button"
              [attr.aria-label]="timed ? ui.moreSeconds : ui.moreReps"
              [disabled]="!!stopwatch?.running"
              (repeatStep)="step('reps', 1)"
            >
              <ui-icon name="plus" [size]="16" />
            </button>
          </span>
        </label>
        @if (!timed) {
          <label [title]="ui.rirTitle"
            >RIR
            <select name="rir" aria-label="RIR" [(ngModel)]="rir">
              <option [ngValue]="null">—</option>
              @for (r of options; track r) {
                <option [ngValue]="r">{{ r }}</option>
              }
            </select>
          </label>
        }
      </div>
      @if (stopwatch; as watch) {
        <div class="stopwatch" [class.running]="watch.running">
          <div>
            <small>{{ ui.stopwatch }}</small>
            <b role="timer" [attr.aria-label]="ui.stopwatch">{{ watch.seconds() }} s</b>
          </div>
          <button
            type="button"
            class="secondary"
            [disabled]="watch.seconds() >= 9999"
            (click)="error = ''; watch.toggle()"
          >
            <ui-icon [name]="watch.running ? 'pause' : 'play'" [size]="17" />
            {{ watch.running ? ui.pause : watch.active ? ui.resume : ui.start }}
          </button>
          <button
            type="button"
            class="secondary"
            [attr.aria-label]="ui.resetStopwatch"
            [title]="ui.resetStopwatch"
            (click)="resetStopwatch()"
          >
            <ui-icon name="reset" />
          </button>
        </div>
      }
      @if (error) {
        <p class="danger" role="alert">{{ ui[error] }}</p>
      }
      <button class="primary wide" type="submit" [disabled]="stopwatch?.active && !stopwatch?.seconds()">
        <ui-icon name="check" />{{ edit() ? ui.saveChanges : ui.logSet }}
      </button>
    </form>
  `,
})
export class SetForm {
  readonly i18n = inject(I18n);
  exercise = input.required<Exercise>();
  sessionID = input<string>();
  previous = input<Series>();
  edit = input(false);
  saved = output<Values>();
  stopwatch?: Stopwatch;
  kg = '';
  reps = '';
  rir: number | null = null;
  options = Array.from({ length: 11 }, (_, i) => i);
  error: 'weightError' | 'repsError' | 'secondsError' | '' = '';
  constructor() {
    effect(() => {
      this.kg = this.i18n.language() === 'es' ? this.kg.replace('.', ',') : this.kg.replace(',', '.');
    });
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes['exercise'] || changes['sessionID']) {
      this.stopwatch?.dispose();
      const session = this.sessionID();
      this.stopwatch =
        session && !this.edit() && this.exercise().unit === 'seconds'
          ? new Stopwatch(session, this.exercise().id)
          : undefined;
    }
    const old: Series | undefined = changes['previous']?.previousValue;
    if (old && (Number(this.kg.replace(',', '.')) !== old.kg || Number(this.reps) !== old.reps)) return;
    const p = this.previous();
    this.kg = p ? this.i18n.inputValue(p.kg) : this.exercise().weights ? '' : '0';
    this.reps = p ? String(p.reps) : '';
    this.rir = this.exercise().unit === 'reps' && this.edit() && p ? p.rir : null;
  }
  ngOnDestroy() {
    this.stopwatch?.dispose();
  }
  manualCount(value: string) {
    if (this.stopwatch?.active) this.stopwatch.reset();
    this.reps = value;
  }
  resetStopwatch() {
    this.stopwatch?.reset();
    this.reps = '0';
    this.error = '';
  }
  step(field: 'kg' | 'reps', delta: number) {
    if (field === 'reps' && this.stopwatch?.active) this.manualCount(String(this.stopwatch.seconds()));
    const current = Number(this[field].replace(',', '.')) || 0;
    this[field] = this.i18n.inputValue(
      Math.min(9999, Math.max(field === 'kg' ? 0 : 1, Math.round((current + delta) * 100) / 100)),
    );
  }
  submit() {
    const kg = this.kg.trim().replace(',', '.') || (this.exercise().weights ? '' : '0');
    if (!/^\d{1,4}(\.\d{1,2})?$/.test(kg) || Number(kg) > 9999) {
      this.error = 'weightError';
      return;
    }
    const count = this.stopwatch?.active ? String(this.stopwatch.currentSeconds()) : this.reps;
    if (!/^\d{1,4}$/.test(count) || Number(count) < 1) {
      this.error = this.exercise().unit === 'seconds' ? 'secondsError' : 'repsError';
      return;
    }
    this.error = '';
    this.saved.emit({ kg: Number(kg), reps: Number(count), rir: this.rir });
    if (this.stopwatch?.active) {
      this.stopwatch.reset();
      this.reps = count;
    }
    if (!this.edit()) this.rir = null;
  }
}
