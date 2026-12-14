import { Capacitor, registerPlugin, type Plugin } from '@capacitor/core';
import { effect, inject, Injectable, signal } from '@angular/core';
import { Journal } from './journal';
import { setsOf, type Session } from './model';
import { estimateEnergy, readingsSchema, snapshotSchema, trainingMetrics, type Report } from './training';

type WatchStatus = 'unpaired' | 'missing' | 'ready' | 'connecting' | 'permission' | 'offline';

interface HealthPlugin extends Plugin {
  submit(options: { json: string; start: boolean; kcal?: number }): Promise<void>;
  setRest(options: { seconds: number }): Promise<void>;
  snapshot(): Promise<{ json: string; storageError: boolean; watchStatus?: WatchStatus }>;
  acknowledge(options: { id: string; token: string }): Promise<void>;
}

const host = Capacitor.getPlatform() === 'ios' ? registerPlugin<HealthPlugin>('ForzaHealth') : null;

@Injectable({ providedIn: 'root' })
export class Health {
  private readonly db = inject(Journal);
  private readonly reports = signal<Record<string, Report>>({});
  readonly error = signal(false);
  readonly available = !!host;
  readonly watchStatus = signal<WatchStatus>('unpaired');
  private refresh = Promise.resolve();
  private lastRestUpdate = 0;

  constructor() {
    if (!host) return;
    effect(() => {
      if (this.db.ready()) this.connect().catch(() => this.error.set(true));
    });
    effect(() => {
      if (this.db.ready()) host.setRest({ seconds: this.db.rest() }).catch(() => this.error.set(true));
    });
  }

  private async connect() {
    if (!host) return;
    await host.addListener('readings', ({ id, json }: { id: string; json: string }) => {
      try {
        const readings = readingsSchema.parse(JSON.parse(json));
        this.reports.update((all) =>
          all[id]?.state === 'watch' ? { ...all, [id]: { state: 'watch', readings } } : all,
        );
      } catch {
        this.error.set(true);
      }
    });
    const refresh = () => {
      this.refresh = this.refresh.then(() => this.pull()).catch(() => this.error.set(true));
    };
    await host.addListener('changed', refresh);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh();
    });
    refresh();
  }

  private async pull() {
    if (!host) return;
    const { json, storageError, watchStatus } = await host.snapshot();
    this.watchStatus.set(watchStatus ?? 'unpaired');
    const snapshot = snapshotSchema.parse(JSON.parse(json));
    this.reports.set(snapshot.reports);
    this.error.set(storageError);
    for (const [id, { token, workout }] of Object.entries(snapshot.inbox)) {
      if (workout.id !== id) throw new Error('Mismatched workout');
      const { rest, ...session } = workout;
      if (await this.db.receiveWatch(session, rest)) await host.acknowledge({ id, token });
    }
  }

  // Only react to explicit edits of a live workout, never to imports or history edits.
  submit(session: Session, start = false, restUntil?: number) {
    if (!host) return;
    const kcal = session.end ? estimateEnergy(session, this.db.data().weights, session.end) : undefined;
    const last = start || restUntil !== undefined ? setsOf(session).at(-1) : undefined;
    let rest;
    if (last) {
      this.lastRestUpdate = Math.max(last.at + 1, this.lastRestUpdate + 1, Date.now());
      rest = { setID: last.id, until: restUntil ?? this.db.until(), updated: this.lastRestUpdate };
    }
    host
      .submit({ json: JSON.stringify({ ...session, rest }), start, kcal })
      .catch(() => this.error.set(true));
  }

  metrics(session: Session, now: number) {
    return trainingMetrics(session, this.db.data().weights, now, this.reports()[session.id]);
  }
}
