import { computed, effect, Injectable, signal } from '@angular/core';
import type { Exercise } from './catalog';
import { en } from './i18n/en';
import { es } from './i18n/es';

const translations = { en, es };
export type Language = keyof typeof translations;
const key = 'forza-language';

function savedLanguage(): Language {
  try {
    return localStorage.getItem(key) === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly current = signal(savedLanguage());
  readonly language = this.current.asReadonly();
  readonly text = computed(() => translations[this.language()]);
  readonly locale = computed(() => (this.language() === 'es' ? 'es-ES' : 'en-GB'));
  readonly saveFailed = signal(false);
  private readonly numbers = computed(
    () => new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 2 }),
  );
  private readonly dates = computed(
    () =>
      new Intl.DateTimeFormat(this.locale(), {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
  );
  private readonly times = computed(
    () =>
      new Intl.DateTimeFormat(this.locale(), {
        hour: '2-digit',
        minute: '2-digit',
      }),
  );

  constructor() {
    effect(() => {
      document.documentElement.lang = this.language();
      document.title = this.text().pageTitle;
    });
  }

  setLanguage(language: Language) {
    this.current.set(language);
    try {
      localStorage.setItem(key, language);
      this.saveFailed.set(false);
    } catch {
      this.saveFailed.set(true);
    }
  }

  readonly num = (value: number) => this.numbers().format(value);
  readonly date = (at: number) => this.dates().format(at);
  readonly clock = (at: number) => this.times().format(at);
  setSummary(exercise: Exercise, kg: number, count: number) {
    const ui = this.text();
    if (exercise.unit === 'seconds') {
      return (
        count + ' ' + (exercise.perSide ? ui.sideSeconds : 's') + (kg ? ' · ' + this.num(kg) + ' kg' : '')
      );
    }
    return this.num(kg) + ' kg × ' + ui.repCount(count);
  }
  inputValue(value: number) {
    return this.language() === 'es' ? String(value).replace('.', ',') : String(value);
  }
}
