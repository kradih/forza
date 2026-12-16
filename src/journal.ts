import { native } from './native';
import { computed, inject, Injectable, signal } from '@angular/core';
import { get, update } from 'idb-keyval';
import { I18n } from './i18n';
import { Folder, FolderError, folderSupported } from './folder';
import {
  uuid,
  backupSchema,
  compute,
  empty,
  merge,
  setsOf,
  type Backup,
  type FoodEntry,
  type WeightEntry,
  type PainEntry,
  type Session,
  type Routine,
} from './model';

@Injectable({ providedIn: 'root' })
export class Journal {
  private readonly i18n = inject(I18n);
  private readonly folder = new Folder();
  private readonly tabs = new BroadcastChannel('forza');
  private device = '';
  private restUpdated = 0;
  private pending?: number;
  private retry = false;
  readonly supported = folderSupported;
  readonly folderName = signal('');
  readonly lastSync = signal(0);
  readonly syncing = signal(false);
  private readonly syncFailure = signal<
    'restoreError' | 'folderError' | 'unlinkError' | 'syncError' | FolderError | null
  >(null);
  private readonly storageFailure = signal<'openError' | 'writeError' | null>(null);
  readonly syncError = computed(() => {
    const failure = this.syncFailure();
    if (!failure) return '';
    const ui = this.i18n.text();
    if (failure instanceof FolderError)
      return failure.reason === 'readError' ? ui.readError(failure.filename) : ui.permissionError;
    return ui[failure];
  });
  readonly error = computed(() => {
    const failure = this.storageFailure();
    return failure ? this.i18n.text()[failure] : '';
  });
  readonly ready = signal(false);
  readonly data = signal<Backup>(empty());
  readonly routines = computed(() => this.data().routines.filter((r) => !r.deleted));
  readonly sessions = computed(() =>
    this.data()
      .sessions.filter((s) => !s.deleted)
      .sort((a, b) => b.start - a.start),
  );
  readonly pain = computed(() =>
    this.data()
      .pain.filter((p) => !p.deleted)
      .sort((a, b) => b.at - a.at),
  );
  readonly stats = computed(() => compute(this.sessions()));
  readonly rest = signal(90);
  readonly until = signal(0);

  constructor() {
    void this.load();
    this.tabs.onmessage = async () => {
      const other = await get<Backup>('journal');
      if (other) this.combine(other);
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) void this.sync();
    });
    window.addEventListener('online', () => void this.sync());
    window.setInterval(() => {
      if (!document.hidden && !this.syncError()) void this.sync();
    }, 60_000);
  }

  private async load() {
    try {
      await update<string>('device', (old) => old || uuid());
      this.device = (await get<string>('device'))!;
      const saved = await get('journal');
      if (saved) this.data.set(backupSchema.parse(saved));
      // Reload may interrupt an IndexedDB transaction. Replay its small pending
      // patch before showing the journal, even if the previous tab has closed.
      for (const key of Object.keys(localStorage).filter((k) => k.startsWith('forza-pending-'))) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        this.combine(backupSchema.parse(JSON.parse(raw)));
        await this.persist(this.data(), key);
      }
      this.rest.set(Number(localStorage.getItem('forza-rest') ?? 90));
      this.until.set(Number(localStorage.getItem('forza-until') ?? 0));
      this.restUpdated = Number(localStorage.getItem('forza-rest-updated') ?? 0);
      this.ready.set(true);
    } catch {
      this.storageFailure.set('openError');
      return;
    }
    try {
      this.folderName.set((await this.folder.restore()) ?? '');
      await this.sync();
    } catch {
      this.syncFailure.set('restoreError');
    }
  }

  setRest(seconds: number) {
    this.rest.set(seconds);
    try {
      localStorage.setItem('forza-rest', String(seconds));
    } catch {
      this.writeError();
    }
  }
  setUntil(at: number) {
    this.until.set(at);
    try {
      localStorage.setItem('forza-until', String(at));
    } catch {
      this.writeError();
    }
  }
  private rememberRestUpdate(updated: number) {
    this.restUpdated = updated;
    try {
      localStorage.setItem('forza-rest-updated', String(updated));
    } catch {
      this.writeError();
    }
  }
  restForWatch(last: { id: string; at: number }, until?: number) {
    // Reconnecting alone must not make an older timer look like a new edit.
    if (until !== undefined || this.restUpdated < last.at) {
      this.rememberRestUpdate(Math.max(last.at + 1, this.restUpdated + 1, Date.now()));
    }
    return { setID: last.id, until: until ?? this.until(), updated: this.restUpdated };
  }
  private writeError() {
    this.storageFailure.set('writeError');
  }
  private async persist(snapshot: Backup, pendingKey?: string) {
    try {
      await update<Backup>('journal', (old) => (old ? merge(old, snapshot) : snapshot));
      if (pendingKey) localStorage.removeItem(pendingKey);
      this.tabs.postMessage(true);
      this.storageFailure.set(null);
      return true;
    } catch {
      this.writeError();
      return false;
    }
  }
  private combine(incoming: Backup) {
    const combined = merge(this.data(), incoming);
    if (JSON.stringify(this.data()) === JSON.stringify(combined)) return false;
    this.data.set(combined);
    return true;
  }
  save(item: Session | Routine | PainEntry | FoodEntry | WeightEntry) {
    const patch: Backup = { version: 1, sessions: [], routines: [], pain: [], foods: [], weights: [] };
    if ('sets' in item) patch.sessions.push(item);
    else if ('score' in item) patch.pain.push(item);
    else if ('kcal' in item) patch.foods.push(item);
    else if ('kg' in item) patch.weights.push(item);
    else patch.routines.push(item);
    if (this.combine(patch)) this.changed(patch);
  }
  async receiveWatch(session: Session, rest?: { setID: string; until: number; updated: number }) {
    const patch: Backup = { version: 1, sessions: [session], routines: [], pain: [], foods: [], weights: [] };
    const previous = this.sessions().find((s) => !s.end);
    const changed = this.combine(patch);
    const active = this.sessions().find((s) => !s.end);
    if (active?.id === session.id) {
      const last = setsOf(active).at(-1);
      const newSet = previous?.id !== session.id || setsOf(previous).at(-1)?.id !== last?.id;
      // Rest edits travel independently of sets. Ignore replays, including after a reload.
      const earlier = rest && rest.updated === this.restUpdated && rest.until < this.until();
      if (rest && rest.setID === last?.id && (newSet || rest.updated > this.restUpdated || earlier)) {
        this.setUntil(rest.until > Date.now() ? rest.until : 0);
        this.rememberRestUpdate(rest.updated);
      } else if (newSet) {
        this.setUntil(0);
        this.rememberRestUpdate(0);
      }
    } else if (previous?.id === session.id) this.setUntil(0);
    return changed ? this.changed(patch) : this.persist(this.data());
  }
  private changed(patch: Backup) {
    const key = 'forza-pending-' + uuid();
    try {
      localStorage.setItem(key, JSON.stringify(patch));
    } catch {
      /* A large import can exceed localStorage. Still write to IndexedDB. */
    }
    const write = this.persist(this.data(), key);
    window.clearTimeout(this.pending);
    this.pending = window.setTimeout(() => this.sync(), 750);
    return write;
  }
  async connect() {
    try {
      this.folderName.set(await this.folder.choose(this.i18n.language()));
      this.lastSync.set(0);
      await this.sync(true);
    } catch (e) {
      if ((e as Error).name !== 'AbortError' && (e as { code?: string }).code !== 'CANCELLED')
        this.syncFailure.set('folderError');
    }
  }
  async disconnect() {
    try {
      await this.folder.forget();
      this.folderName.set('');
      this.lastSync.set(0);
      this.syncFailure.set(null);
    } catch {
      this.syncFailure.set('unlinkError');
    }
  }
  async sync(manual = false) {
    if (!this.folderName() || !this.ready()) return;
    if (this.syncing()) {
      this.retry = true;
      return;
    }
    this.syncing.set(true);
    try {
      const result = await this.folder.sync(this.device, this.data(), manual);
      if (this.combine(result)) await this.persist(this.data());
      this.syncFailure.set(null);
      this.lastSync.set(Date.now());
    } catch (e) {
      this.syncFailure.set(e instanceof FolderError ? e : 'syncError');
    } finally {
      this.syncing.set(false);
      if (this.retry) {
        this.retry = false;
        void this.sync();
      }
    }
  }
  async import(file: File) {
    const backup = backupSchema.parse(JSON.parse(await file.text()));
    if (this.combine(backup)) this.changed(backup);
  }
  async export() {
    if (native)
      return native.exportBackup({
        language: this.i18n.language(),
        data: JSON.stringify(this.data(), null, 2),
      });
    const file = new File([JSON.stringify(this.data(), null, 2)], this.i18n.text().backupFile, {
      type: 'application/json',
    });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
}
