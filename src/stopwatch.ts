import { signal } from '@angular/core';

// Keep the running set separate from the rest countdown and the saved journal.
export class Stopwatch {
  readonly seconds = signal(0);
  private started: number | null = null;
  private elapsed = 0;
  private timeout?: number;
  private readonly key: string;

  constructor(session: string, exercise: string) {
    this.key = 'forza-stopwatch-' + session + '/' + exercise;
    try {
      const state = JSON.parse(sessionStorage.getItem(this.key) ?? 'null');
      if (state && Number.isSafeInteger(state.elapsed) && state.elapsed >= 0) {
        this.elapsed = state.elapsed;
        if (Number.isSafeInteger(state.started)) this.started = state.started;
        this.tick();
      }
    } catch {
      // Timing still works when storage is unavailable.
    }
  }

  get running() {
    return this.started !== null;
  }
  get active() {
    return this.running || this.elapsed > 0;
  }
  private milliseconds() {
    return this.elapsed + (this.started === null ? 0 : Math.max(0, Date.now() - this.started));
  }
  currentSeconds() {
    return Math.min(9999, Math.floor(this.milliseconds() / 1000));
  }
  toggle() {
    if (this.running) {
      this.elapsed = this.milliseconds();
      this.started = null;
    } else {
      this.started = Date.now();
    }
    this.tick();
    this.persist();
  }
  reset() {
    this.dispose();
    this.started = null;
    this.elapsed = 0;
    this.seconds.set(0);
    this.persist();
  }
  dispose() {
    window.clearTimeout(this.timeout);
  }
  private tick() {
    this.dispose();
    const ms = this.milliseconds();
    this.seconds.set(Math.min(9999, Math.floor(ms / 1000)));
    if (ms >= 9999000) {
      this.elapsed = 9999000;
      this.started = null;
      this.persist();
    } else if (this.running) {
      // Derive elapsed seconds from timestamps even after the app has been in the background.
      this.timeout = window.setTimeout(() => this.tick(), 1000 - (ms % 1000));
    }
  }
  private persist() {
    try {
      if (this.active) {
        sessionStorage.setItem(this.key, JSON.stringify({ elapsed: this.elapsed, started: this.started }));
      } else sessionStorage.removeItem(this.key);
    } catch {
      // The in-memory clock is independent of session storage.
    }
  }
}
