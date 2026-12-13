import { Component, computed, input, output, signal, type SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideDynamicIcon,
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
import { num, type Series } from './model';

const icons = {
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
    <div class="search">
      <ui-icon name="search" /><input
        type="search"
        placeholder="Buscar ejercicio o músculo…"
        aria-label="Buscar ejercicio"
        [(ngModel)]="query"
      />
    </div>
    <div class="chips">
      @for (g of groups; track g) {
        <button [class.selected]="group() === g" (click)="group.set(g)">{{ g }}</button>
      }
    </div>
    <div [class]="picker() ? 'choices' : 'library'">
      @for (e of found(); track e.id) {
        <button (click)="chosen.emit(e)" [disabled]="used().includes(e.id)">
          <img [src]="e.image" alt="" loading="lazy" />
          <span
            ><b>{{ e.name }}</b
            ><small>{{ e.group }} · {{ equipment(e) }}</small></span
          >
          @if (picker()) {
            <ui-icon [name]="used().includes(e.id) ? 'check' : 'plus'" />
          }
        </button>
      } @empty {
        <p class="empty">No hay ejercicios con esos filtros.</p>
      }
    </div>
  `,
})
export class ExerciseList {
  readonly equipment = equipment;
  picker = input(false);
  used = input<string[]>([]);
  chosen = output<Exercise>();
  groups = ['Todos', 'Mancuernas', 'Peso corporal', ...groups];
  query = signal('');
  group = signal('Todos');
  found = computed(() =>
    catalog.filter((e) => {
      const g = this.group();
      return (
        (g === 'Todos' ||
          g === e.group ||
          (g === 'Mancuernas' && e.weights) ||
          (g === 'Peso corporal' && !e.weights)) &&
        matches(e, this.query())
      );
    }),
  );
}

export type Values = Pick<Series, 'kg' | 'reps' | 'rir'>;

@Component({
  selector: 'set-form',
  imports: [FormsModule, Icon],
  template: `
    <form (ngSubmit)="submit()" novalidate>
      @if (previous(); as p) {
        @if (!edit()) {
          <small class="previous"
            >Última serie · {{ num(p.kg) }} kg × {{ p.reps }} rep.{{
              p.rir === null ? '' : ' · RIR ' + p.rir
            }}</small
          >
        }
      }
      <div class="fields">
        <label
          >{{ exercise().weights ? 'Kg por mancuerna' : 'Lastre (kg)' }}
          <span class="stepper">
            <button type="button" aria-label="Bajar peso" (click)="step('kg', -0.5)">
              <ui-icon name="minus" [size]="16" />
            </button>
            <input
              autocomplete="off"
              name="kg"
              aria-label="Peso en kg"
              inputmode="decimal"
              placeholder="0"
              [(ngModel)]="kg"
              (focus)="$any($event.target).select()"
            />
            <button type="button" aria-label="Subir peso" (click)="step('kg', 0.5)">
              <ui-icon name="plus" [size]="16" />
            </button>
          </span>
        </label>
        <label
          >{{ exercise().perSide ? 'Rep. por lado' : 'Repeticiones' }}
          <span class="stepper">
            <button type="button" aria-label="Menos repeticiones" (click)="step('reps', -1)">
              <ui-icon name="minus" [size]="16" />
            </button>
            <input
              name="reps"
              aria-label="Repeticiones"
              inputmode="numeric"
              placeholder="—"
              [(ngModel)]="reps"
              (focus)="$any($event.target).select()"
            />
            <button type="button" aria-label="Más repeticiones" (click)="step('reps', 1)">
              <ui-icon name="plus" [size]="16" />
            </button>
          </span>
        </label>
        <label title="Repeticiones en reserva"
          >RIR
          <select name="rir" aria-label="RIR" [(ngModel)]="rir">
            <option [ngValue]="null">—</option>
            @for (r of options; track r) {
              <option [ngValue]="r">{{ r }}</option>
            }
          </select>
        </label>
      </div>
      @if (error) {
        <p class="danger" role="alert">{{ error }}</p>
      }
      <button class="primary wide" type="submit">
        <ui-icon name="check" />{{ edit() ? 'Guardar cambios' : 'Registrar serie' }}
      </button>
    </form>
  `,
})
export class SetForm {
  readonly num = num;
  exercise = input.required<Exercise>();
  previous = input<Series>();
  edit = input(false);
  saved = output<Values>();
  kg = '';
  reps = '';
  rir: number | null = null;
  options = Array.from({ length: 11 }, (_, i) => i);
  error = '';
  ngOnChanges(changes: SimpleChanges) {
    const old: Series | undefined = changes['previous']?.previousValue;
    if (old && (Number(this.kg.replace(',', '.')) !== old.kg || Number(this.reps) !== old.reps)) return;
    const p = this.previous();
    this.kg = p ? String(p.kg).replace('.', ',') : this.exercise().weights ? '' : '0';
    this.reps = p ? String(p.reps) : '';
    this.rir = this.edit() && p ? p.rir : null;
  }
  step(field: 'kg' | 'reps', delta: number) {
    const current = Number(this[field].replace(',', '.')) || 0;
    this[field] = String(Math.max(field === 'kg' ? 0 : 1, Math.round((current + delta) * 100) / 100)).replace(
      '.',
      ',',
    );
  }
  submit() {
    const kg = this.kg.trim().replace(',', '.') || (this.exercise().weights ? '' : '0');
    if (!/^\d{1,4}(\.\d{1,2})?$/.test(kg) || Number(kg) > 9999) {
      this.error = 'Indica el peso en kg, con hasta dos decimales. Usa 0 si no llevas peso.';
      return;
    }
    if (!/^\d{1,4}$/.test(this.reps) || Number(this.reps) < 1) {
      this.error = 'Indica al menos una repetición.';
      return;
    }
    this.error = '';
    this.saved.emit({ kg: Number(kg), reps: Number(this.reps), rir: this.rir });
    if (!this.edit()) this.rir = null;
  }
}
