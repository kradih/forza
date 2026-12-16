import { Component, computed, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RatingScale, PainList } from './feedback';
import { Statistics } from './statistics';
import { Nutrition } from './nutrition';
import { I18n } from './i18n';
import { Journal } from './journal';
import { Health } from './health';
import { catalog, exercises, equipment, matches, type Exercise } from './catalog';
import {
  uuid,
  bodyAreas,
  sides,
  type PainEntry,
  day,
  nameKey,
  type Medal,
  setsOf,
  startSession,
  timer,
  total,
  type Routine,
  type Series,
  type Session,
} from './model';
import { ExerciseList, ExerciseRecords, Icon, SetForm, type Values } from './ui';

type Modal =
  | 'settings'
  | 'exercise'
  | 'picker'
  | 'routine'
  | 'builder'
  | 'pickRoutine'
  | 'edit'
  | 'deleteSet'
  | 'pain'
  | 'deletePain'
  | 'finish'
  | 'deleteSession'
  | 'deleteRoutine'
  | 'removeExercise'
  | 'rename'
  | 'prInfo'
  | 'sync'
  | 'done'
  | 'none';

@Component({
  selector: 'forza-app',
  imports: [
    FormsModule,
    ExerciseList,
    ExerciseRecords,
    Icon,
    SetForm,
    RatingScale,
    PainList,
    Statistics,
    Nutrition,
  ],
  templateUrl: './app.html',
})
export class App {
  readonly i18n = inject(I18n);
  readonly db = inject(Journal);
  readonly health = inject(Health);
  readonly ex = exercises;
  readonly equipment = equipment;
  readonly clock = this.i18n.clock;
  readonly date = this.i18n.date;
  readonly num = this.i18n.num;
  readonly timer = timer;
  readonly total = total;
  readonly sets = setsOf;
  readonly count = catalog.length;
  readonly nav = [
    { id: 'entrenar', icon: 'dumbbell', label: 'train' },
    { id: 'historial', icon: 'history', label: 'history' },
    { id: 'ejercicios', icon: 'grid', label: 'exercises' },
    { id: 'nutricion', icon: 'food', label: 'nutrition' },
    { id: 'stats', icon: 'chart', label: 'stats' },
    { id: 'records', icon: 'trophy', label: 'records' },
  ] as const;
  readonly route = signal(location.hash.slice(1) || 'entrenar');
  readonly session = computed(() => this.db.sessions().find((s) => 'sesion/' + s.id === this.route()));
  readonly active = computed(() => this.db.sessions().find((s) => !s.end));
  readonly statsExercise = computed(() => {
    const route = this.route();
    const id = route.slice('stats/'.length);
    return route.startsWith('stats/') && Object.hasOwn(exercises, id) ? exercises[id] : undefined;
  });
  readonly current = computed(() => {
    const session = this.session();
    if (session) return session.end ? 'historial' : 'entrenar';
    if (this.statsExercise()) return 'stats';
    return this.nav.some((n) => n.id === this.route()) ? this.route() : 'entrenar';
  });
  readonly now = signal(Date.now());
  readonly remaining = computed(() => Math.max(0, Math.ceil((this.db.until() - this.now()) / 1000)));
  readonly today = computed(() => day(this.now()));
  readonly todayLabel = computed(() =>
    new Date(this.today() + 'T12:00:00').toLocaleDateString(this.i18n.locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }),
  );
  readonly offset = signal(0);
  readonly week = computed(() => {
    const d = new Date(this.today() + 'T12:00:00');
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + this.offset() * 7);
    const days = this.i18n.text().weekdays.map((name, i) => {
      const dt = new Date(d);
      dt.setDate(dt.getDate() + i);
      const key = day(dt.getTime());
      const sessions = this.db.sessions().filter((s) => day(s.start) === key && setsOf(s).length > 0);
      return {
        name,
        key,
        short: dt.toLocaleDateString(this.i18n.locale(), { day: 'numeric', month: 'short' }),
        number: dt.getDate(),
        sessions,
      };
    });
    const sessions = days.flatMap((d) => d.sessions);
    const sets = sessions.flatMap((s) => setsOf(s));
    return { days, sessions: sessions.length, sets: sets.length, volume: total(sets) };
  });
  readonly query = signal('');
  readonly bestSession = computed(() => {
    let best: { session: Session; volume: number } | undefined;
    for (const session of this.db.sessions()) {
      const volume = total(setsOf(session));
      if (volume > (best?.volume ?? 0)) best = { session, volume };
    }
    return best;
  });
  readonly records = computed(() =>
    Array.from(this.db.stats().records, ([id, r]) => ({
      ...r,
      exercise: exercises[id],
      weights: Array.from(r.bestByWeight.entries()).sort((a, b) => b[0] - a[0]),
    }))
      .filter((r) => matches(r.exercise, this.query()))
      .sort((a, b) => b.last.at - a.last.at),
  );
  readonly modal = signal<Modal>('none');
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  readonly message = signal('');
  readonly expanded = signal('');
  readonly suggestions = computed(() => {
    const recent = [...this.db.stats().records.entries()].sort((a, b) => b[1].last.at - a[1].last.at);
    return [...new Set([...recent.map(([id]) => id), 'press', 'remo1', 'copa', 'martillo'])].slice(0, 4);
  });
  readonly focused = computed(() => {
    const session = this.session();
    return (
      this.expanded() || session?.sets.filter((t) => !t.deleted).at(-1)?.exercise || session?.exercises[0]
    );
  });
  private notification?: number;
  selected!: Exercise;
  editing!: Series;
  draft!: Routine;
  creating = false;
  title = '';
  readonly bodyAreas = bodyAreas;
  readonly sides = sides;
  readonly sessionPain = computed(() => this.db.pain().filter((p) => p.session === this.session()?.id));
  effort: number | null = null;
  feeling = '';
  painDraft!: Omit<PainEntry, 'area' | 'score'> & { area: PainEntry['area'] | null; score: number | null };
  private returnToFinish = false;
  readonly transfer = signal('');
  customRest = false;
  minutes: number | null = 0;
  seconds: number | null = 0;
  readonly restOptions = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];

  constructor() {
    window.setInterval(() => {
      const now = Date.now();
      if (this.db.until() && this.db.until() <= now) {
        if (now - this.db.until() < 5000 && this.active()) {
          this.toast(this.i18n.text().restDone);
          navigator.vibrate?.([150, 75, 150]);
        }
        this.db.setUntil(0);
      }
      this.now.set(now);
    }, 1000);
  }
  @HostListener('window:hashchange')
  routeChanged() {
    const next = location.hash.slice(1) || 'entrenar';
    if (this.route() !== next) this.showPage(next);
  }
  private showPage(route: string) {
    this.close();
    this.route.set(route);
    this.query.set('');
    this.expanded.set('');
    window.scrollTo(0, 0);
  }
  go(route: string) {
    this.showPage(route);
    location.hash = route;
  }
  toast(text: string) {
    this.message.set(text);
    window.clearTimeout(this.notification);
    this.notification = window.setTimeout(() => this.message.set(''), 3000);
  }
  chooseRest(value: number | 'custom') {
    this.customRest = value === 'custom';
    if (value !== 'custom') this.db.setRest(value);
    this.minutes = Math.floor(this.db.rest() / 60);
    this.seconds = this.db.rest() % 60;
  }
  get customSeconds() {
    const { minutes, seconds } = this;
    if (
      minutes === null ||
      seconds === null ||
      !Number.isInteger(minutes) ||
      !Number.isInteger(seconds) ||
      minutes < 0 ||
      minutes > 59 ||
      seconds < 0 ||
      seconds > 59
    )
      return 0;
    return minutes * 60 + seconds;
  }
  show(value: Modal) {
    if (value === 'settings') {
      this.customRest = !this.restOptions.includes(this.db.rest());
      if (this.customRest) this.chooseRest('custom');
    }
    this.transfer.set('');
    this.modal.set(value);
    const dialog = this.dialog().nativeElement;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  close() {
    this.modal.set('none');
    this.dialog().nativeElement.close();
  }
  cancel(event?: Event) {
    event?.preventDefault();
    switch (this.modal()) {
      case 'deletePain':
        this.show('pain');
        break;
      case 'pain':
        this.closePain();
        break;
      case 'deleteSet':
        this.show('edit');
        break;
      case 'deleteRoutine':
      case 'pickRoutine':
        this.show('builder');
        break;
      default:
        this.close();
    }
  }
  info(e: Exercise) {
    this.selected = e;
    this.show('exercise');
  }
  displayName(item: Routine | Session) {
    const key = nameKey(item);
    return key ? this.i18n.text()[key] : item.name;
  }
  medalText(medals: Medal[]) {
    return 'PR · ' + medals.map((key) => this.i18n.text()[key]).join(' · ');
  }
  preview(r: Routine) {
    this.creating = false;
    this.draft = { ...structuredClone(r), name: this.displayName(r), nameKey: nameKey(r) };
    this.show('routine');
  }
  newRoutine() {
    this.creating = true;
    this.draft = { id: uuid(), updated: 0, deleted: false, name: '', exercises: [], cover: 0 };
    this.show('builder');
  }
  moveUp(index: number) {
    const ids = this.draft.exercises;
    [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
  }
  saveRoutine(deleted = false) {
    const ui = this.i18n.text();
    const name = this.draft.name.trim() || ui.routine;
    const originalKey = this.draft.nameKey;
    const key = originalKey && name === ui[originalKey] ? originalKey : undefined;
    this.db.save({ ...this.draft, name, nameKey: key, updated: Date.now(), deleted });
    this.close();
    this.toast(deleted ? ui.routineDeleted : ui.routineSaved);
  }
  open(s: Session) {
    this.go('sesion/' + s.id);
    this.expanded.set(s.sets.filter((t) => !t.deleted).at(-1)?.exercise || s.exercises[0] || '');
  }
  start(template?: Routine | Session) {
    const running = this.active();
    if (running) {
      this.open(running);
      return;
    }
    const session = startSession(
      template ? this.displayName(template) : this.i18n.text().freeWorkout,
      template?.exercises,
    );
    session.nameKey = template ? nameKey(template) : 'freeWorkout';
    this.db.save(session);
    this.health.submit(session, true);
    this.db.setUntil(0);
    this.open(session);
    navigator.storage?.persist?.().catch(() => {});
  }
  private patch(s: Session, changes: Partial<Session>, restUntil?: number) {
    const next = { ...s, ...changes, updated: Math.max(s.updated + 1, Date.now()) };
    this.db.save(next);
    if (s.end === null) {
      if (restUntil !== undefined) this.db.setUntil(restUntil);
      else if (changes.sets && setsOf(s).at(-1)?.id !== setsOf(next).at(-1)?.id) this.db.setUntil(0);
      this.health.submit(next, false, restUntil);
    }
  }
  adjustRest(s: Session, until: number) {
    this.db.setUntil(until);
    this.health.submit(s, false, until);
  }
  rename(s: Session) {
    this.title = this.displayName(s);
    this.show('rename');
  }
  saveName(s: Session) {
    if (!this.title.trim()) return;
    if (this.title.trim() !== this.displayName(s))
      this.patch(s, { name: this.title.trim(), nameKey: undefined });
    this.close();
  }
  addExercise(e: Exercise): void {
    if (this.modal() === 'pickRoutine') {
      this.draft.exercises.push(e.id);
      this.show('builder');
      return;
    }
    const s = this.session() || this.active();
    if (!s || s.end) {
      this.start();
      return this.addExercise(e);
    }
    if (!s.exercises.includes(e.id)) this.patch(s, { exercises: [...s.exercises, e.id] });
    this.close();
    if (!this.session()) this.open(s);
    this.expanded.set(e.id);
    this.scrollToExercise(e.id);
  }
  private scrollToExercise(id: string) {
    window.setTimeout(() => document.getElementById('move-' + id)?.scrollIntoView({ block: 'nearest' }), 60);
  }
  toggleExercise(id: string) {
    if (this.focused() === id) {
      this.expanded.set('none');
      return;
    }
    this.expanded.set(id);
    this.scrollToExercise(id);
  }
  removeExercise(s: Session, id: string) {
    const updated = Math.max(s.updated + 1, Date.now());
    this.patch(s, {
      exercises: s.exercises.filter((x) => x !== id),
      sets: s.sets.map((t) => (t.exercise === id ? { ...t, deleted: true, updated } : t)),
    });
    this.expanded.set('');
    this.close();
  }
  confirmRemove(id: string) {
    this.selected = exercises[id];
    this.show('removeExercise');
  }
  record(s: Session, id: string, values: Values) {
    const at = Math.max(s.start, Date.now(), (s.sets.at(-1)?.at ?? 0) + 1);
    const set: Series = { id: uuid(), exercise: id, at, updated: at, deleted: false, ...values };
    const restUntil = this.db.rest() ? at + this.db.rest() * 1000 : 0;
    this.patch(s, { sets: [...s.sets, set] }, restUntil);
    this.now.set(at);
    window.setTimeout(
      () => document.querySelector('.move-body set-form')?.scrollIntoView({ block: 'nearest' }),
      60,
    );
    const medals = this.db.stats().medals.get(set.id);
    if (medals) this.toast(this.medalText(medals));
  }
  edit(t: Series) {
    this.editing = t;
    this.show('edit');
  }
  updateSet(s: Session, values?: Values) {
    const sets = s.sets.map((t) =>
      t.id === this.editing.id
        ? { ...t, ...values, updated: Math.max(t.updated + 1, Date.now()), deleted: !values }
        : t,
    );
    this.patch(s, { sets });
    this.close();
  }
  review(s: Session) {
    this.effort = s.effort ?? null;
    this.feeling = s.feeling ?? '';
    this.show('finish');
  }
  openPain(entry?: PainEntry) {
    this.returnToFinish = this.modal() === 'finish';
    this.painDraft = entry
      ? { ...entry }
      : {
          id: uuid(),
          at: Date.now(),
          updated: 0,
          deleted: false,
          session: (this.returnToFinish ? this.session() : this.active())?.id ?? null,
          area: null,
          side: null,
          score: null,
          injury: false,
          notes: '',
        };
    this.show('pain');
  }
  private closePain() {
    if (this.returnToFinish) this.show('finish');
    else this.close();
  }
  savePain(deleted = false) {
    const { area, score, notes, updated } = this.painDraft;
    if (!area || score === null) return;
    this.db.save({
      ...this.painDraft,
      area,
      score,
      deleted,
      notes: deleted ? '' : notes.trim(),
      updated: Math.max(Date.now(), updated + 1),
    });
    this.closePain();
    if (!this.returnToFinish) this.toast(deleted ? this.i18n.text().painDeleted : this.i18n.text().painSaved);
  }
  finish(s: Session) {
    this.patch(s, {
      effort: this.effort,
      feeling: this.feeling.trim(),
      end: s.end ?? Math.max(s.start, Date.now(), s.sets.at(-1)?.at ?? 0),
    });
    if (s.end) {
      this.close();
      return;
    }
    this.db.setUntil(0);
    this.show('done');
  }
  discard(s: Session) {
    if (!s.end) this.db.setUntil(0);
    this.patch(s, { deleted: true });
    this.go(s.end ? 'historial' : 'entrenar');
    this.toast(this.i18n.text().workoutDeleted);
  }
  async import(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    try {
      await this.db.import(file);
      this.transfer.set(this.i18n.text().merged);
    } catch {
      this.transfer.set(this.i18n.text().importError);
    }
    input.value = '';
  }
  async export() {
    try {
      await this.db.export();
    } catch (err) {
      if ((err as Error).name !== 'AbortError' && (err as { code?: string }).code !== 'CANCELLED') {
        this.transfer.set(this.i18n.text().exportError);
      }
    }
  }
}
