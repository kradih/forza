import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  dayTotals,
  fold,
  FoodCatalog,
  portionValue,
  readNumber,
  weightChart,
  type Food,
  type Portion,
} from './food';
import { I18n } from './i18n';
import { Journal } from './journal';
import {
  day,
  foodSchema,
  nutrients,
  uuid,
  validBarcode,
  weightSchema,
  type FoodEntry,
  type Nutrient,
  type WeightEntry,
} from './model';
import { FoodScanner } from './scanner';
import { Icon } from './ui';

type Panel = 'scan' | 'picker' | 'food' | 'weight' | 'history' | 'delete';
const blank: Food = {
  barcode: '',
  name: '',
  unit: 'g',
  serving: null,
  kcal: null,
  protein: null,
  carbs: null,
  fat: null,
};
const noon = (date: string) => new Date(date + 'T12:00:00').getTime();

@Component({
  selector: 'nutrition-journal',
  imports: [FormsModule, Icon, FoodScanner],
  templateUrl: './nutrition.html',
  styleUrl: './nutrition.css',
})
export class Nutrition {
  private readonly db = inject(Journal);
  readonly i18n = inject(I18n);
  readonly num = this.i18n.num;
  readonly nutrients = nutrients;
  readonly today = input.required<string>();
  readonly selected = signal('');
  readonly date = computed(() => this.selected() || this.today());
  readonly foods = computed(() => this.db.data().foods.filter((f) => !f.deleted));
  readonly entries = computed(() => this.foods().filter((f) => f.date === this.date()));
  readonly totals = computed(() => dayTotals(this.entries()));
  readonly partial = computed(() => this.totals().some((total) => total.partial));
  readonly estimated = computed(() => this.entries().some((food) => food.estimated));
  readonly weights = computed(() =>
    this.db
      .data()
      .weights.filter((w) => !w.deleted)
      .sort((a, b) => b.id.localeCompare(a.id)),
  );
  readonly trend = computed(() => weightChart(this.weights()));
  readonly measurement = computed(() => this.weights().find((w) => w.id === this.date()));
  readonly recent = computed(() => {
    const seen = new Set<string>();
    return this.foods()
      .slice()
      .sort((a, b) => b.updated - a.updated)
      .filter((f) => {
        const key = f.barcode ? f.barcode.padStart(13, '0') : fold(f.name);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  });
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  readonly screen = signal<Panel | null>(null);
  readonly loading = signal(false);
  readonly results = signal<Food[] | null>(null);
  readonly error = signal<'badBarcode' | 'catalogError' | 'foodInvalid' | 'weightInvalid' | null>(null);
  private catalog?: FoodCatalog;
  private searchId = 0;
  query = '';
  editing?: FoodEntry | WeightEntry;
  entryDate = '';
  missing = false;
  kg = '';
  isEstimate = false;
  food = blank;
  amount = '';
  values: Record<Nutrient, string> = { kcal: '', protein: '', carbs: '', fat: '' };

  displayDate(date: string) {
    return this.i18n.date(noon(date));
  }

  move(delta: number) {
    const date = new Date(noon(this.date()));
    date.setDate(date.getDate() + delta);
    this.select(day(date.getTime()));
  }

  select(date: string) {
    if (date && date <= this.today()) this.selected.set(date === this.today() ? '' : date);
  }

  show(panel: Panel) {
    this.error.set(null);
    this.screen.set(panel);
    const dialog = this.dialog().nativeElement;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  close() {
    this.searchId++;
    this.loading.set(false);
    this.screen.set(null);
    this.dialog().nativeElement.close();
  }

  picker(scan = false) {
    this.query = '';
    this.results.set(null);
    this.show(scan ? 'scan' : 'picker');
  }

  async search(raw: string) {
    const query = raw.trim();
    if (!query || this.loading()) return;
    this.show('picker');
    this.query = query;
    const digits = query.replace(/[\s-]/g, '');
    const barcode = /^\d+$/.test(digits) ? digits : '';
    if (barcode && !validBarcode(barcode)) {
      this.error.set('badBarcode');
      return;
    }
    const local = this.recent().filter((f) =>
      barcode
        ? f.barcode && f.barcode.padStart(13, '0') === barcode.padStart(13, '0')
        : fold(f.name).includes(fold(query)),
    );
    if (barcode && local.length) {
      this.openFood(local[0]);
      return;
    }
    const id = ++this.searchId;
    this.loading.set(true);
    this.results.set(null);
    try {
      if (!this.catalog) {
        const response = await fetch('foods-es.bin');
        if (!response.ok) throw new Error();
        const bytes = await response.arrayBuffer();
        if (id !== this.searchId) return;
        this.catalog = new FoodCatalog(new Uint8Array(bytes));
      }
      if (barcode) {
        const match = this.catalog.lookup(barcode);
        this.openFood(match ?? { ...blank, barcode });
        this.missing = !match;
      } else {
        const known = new Set(local.map((f) => f.barcode.padStart(13, '0')));
        const matches = this.catalog.search(query).filter((f) => !known.has(f.barcode));
        this.results.set([...local, ...matches].slice(0, 30));
      }
    } catch {
      this.results.set(local);
      this.error.set('catalogError');
    } finally {
      if (id === this.searchId) this.loading.set(false);
    }
  }

  openFood(item: Food | FoodEntry = blank, edit = false) {
    const entry = 'amount' in item ? item : undefined;
    this.editing = edit ? entry : undefined;
    this.entryDate = edit && entry ? entry.date : this.date();
    this.missing = false;
    this.food = { ...item };
    this.amount = this.i18n.inputValue(entry?.amount ?? item.serving ?? (item.unit === 'portion' ? 1 : 100));
    this.isEstimate = entry?.estimated ?? item.unit === 'portion';
    for (const key of nutrients) {
      this.values[key] = item[key] === null ? '' : this.i18n.inputValue(item[key]);
    }
    this.show('food');
  }

  estimate() {
    this.openFood({ ...blank, unit: 'portion' });
  }

  get portion(): Portion {
    return {
      amount: readNumber(this.amount) ?? 0,
      unit: this.food.unit,
      kcal: readNumber(this.values.kcal),
      protein: readNumber(this.values.protein),
      carbs: readNumber(this.values.carbs),
      fat: readNumber(this.values.fat),
    };
  }

  format(value: number | null, key: Nutrient) {
    if (value === null || !Number.isFinite(value)) return '—';
    return key === 'kcal'
      ? this.num(Math.round(value)) + ' kcal'
      : this.num(Math.round(value * 10) / 10) + ' g';
  }

  value(food: Portion, key: Nutrient) {
    return this.format(portionValue(food, key), key);
  }

  saveFood() {
    const parsed = foodSchema.safeParse({
      ...this.food,
      ...this.portion,
      name: this.food.name.trim() || (this.food.unit === 'portion' ? this.i18n.text().unnamedMeal : ''),
      estimated: this.isEstimate,
      date: this.entryDate,
      id: this.editing?.id ?? uuid(),
      updated: Date.now(),
      deleted: false,
    });
    if (!parsed.success) {
      this.error.set('foodInvalid');
      return;
    }
    this.db.save(parsed.data);
    this.close();
  }

  openWeight(weight = this.measurement()) {
    this.editing = weight;
    this.entryDate = weight?.id ?? this.date();
    this.kg = weight ? this.i18n.inputValue(weight.kg) : '';
    this.isEstimate = weight?.estimated ?? false;
    this.show('weight');
  }

  saveWeight() {
    const parsed = weightSchema.safeParse({
      id: this.entryDate,
      kg: readNumber(this.kg),
      estimated: this.isEstimate,
      updated: Date.now(),
      deleted: false,
    });
    if (!parsed.success) {
      this.error.set('weightInvalid');
      return;
    }
    this.db.save(parsed.data);
    this.close();
  }

  remove() {
    if (this.editing) this.db.save({ ...this.editing, updated: Date.now(), deleted: true });
    this.close();
  }
}
