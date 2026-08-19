import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import {
  DateFilter,
  DietFilter,
  PriceFilter,
  RecipeCategory,
  RecipeListItem,
  SortFilter,
} from '../../core/models/recipe.model';
import { RecipeService } from '../../core/services/recipe.service';
import { formatCategory } from '../../core/utils/recipe-format';
import { RecipeCardComponent } from './recipe-card.component';

interface FilterState {
  diet: DietFilter;
  price: PriceFilter;
  date: DateFilter;
  sort: SortFilter;
}

const DEFAULT_FILTERS: FilterState = {
  diet: 'all',
  price: 'all',
  date: 'all',
  sort: 'name_asc',
};

function priceRange(price: PriceFilter): { minPrice?: number; maxPrice?: number } {
  switch (price) {
    case 'under-100':
      return { maxPrice: 99 };
    case '100-200':
      return { minPrice: 100, maxPrice: 200 };
    case '200-300':
      return { minPrice: 201, maxPrice: 300 };
    case '300-plus':
      return { minPrice: 301 };
    default:
      return {};
  }
}

@Component({
  selector: 'app-recipes',
  imports: [ReactiveFormsModule, RecipeCardComponent],
  templateUrl: './recipes.component.html',
  styleUrl: './recipes.component.scss',
})
export class RecipesComponent implements OnInit {
  private readonly recipeService = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly sentinel = viewChild<ElementRef<HTMLElement>>('sentinel');

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly formatCategory = formatCategory;

  protected readonly categories = signal<RecipeCategory[]>([]);
  protected readonly recipes = signal<RecipeListItem[]>([]);
  protected readonly selectedCategory = signal('all');
  protected readonly filters = signal<FilterState>({ ...DEFAULT_FILTERS });
  protected readonly draft = signal<FilterState>({ ...DEFAULT_FILTERS });
  protected readonly panelOpen = signal(false);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly error = signal('');
  protected readonly total = signal(0);
  protected readonly hasMore = signal(false);

  private page = 1;
  private searchTerm = '';
  private requestId = 0;
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => this.setupObserver());
  }

  ngOnInit(): void {
    this.recipeService
      .categories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.categories.set(res.categories),
        error: () => undefined,
      });

    this.searchControl.valueChanges
      .pipe(debounceTime(280), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const next = value.trim();
        this.searchTerm = next.length >= 3 ? next : '';
        this.resetAndLoad();
      });

    this.load(true);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.panelOpen.set(false);
  }

  activeFilterCount(): number {
    const current = this.filters();
    return (
      Number(current.diet !== 'all') +
      Number(current.price !== 'all') +
      Number(current.date !== 'all') +
      Number(current.sort !== 'name_asc')
    );
  }

  togglePanel(): void {
    const next = !this.panelOpen();
    if (next) {
      this.draft.set({ ...this.filters() });
    }
    this.panelOpen.set(next);
  }

  closePanel(): void {
    this.panelOpen.set(false);
  }

  setDraft<K extends keyof FilterState>(key: K, value: FilterState[K]): void {
    this.draft.update((current) => ({ ...current, [key]: value }));
  }

  applyFilters(): void {
    this.filters.set({ ...this.draft() });
    this.panelOpen.set(false);
    this.resetAndLoad();
  }

  clearFilters(): void {
    this.draft.set({ ...DEFAULT_FILTERS });
    this.filters.set({ ...DEFAULT_FILTERS });
    this.panelOpen.set(false);
    this.resetAndLoad();
  }

  selectCategory(category: string): void {
    if (this.selectedCategory() === category) {
      return;
    }
    this.selectedCategory.set(category);
    this.resetAndLoad();
  }

  clearSearch(): void {
    this.searchControl.setValue('');
    this.searchTerm = '';
    this.resetAndLoad();
  }

  resetCategory(): void {
    this.selectedCategory.set('all');
    this.resetAndLoad();
  }

  retry(): void {
    this.resetAndLoad();
  }

  private resetAndLoad(): void {
    this.page = 1;
    this.recipes.set([]);
    this.hasMore.set(false);
    this.load(true);
  }

  private load(initial: boolean): void {
    if (initial) {
      this.loading.set(true);
    } else {
      this.loadingMore.set(true);
    }
    this.error.set('');

    const requestId = ++this.requestId;
    const current = this.filters();

    this.recipeService
      .list({
        page: this.page,
        limit: 20,
        search: this.searchTerm,
        category: this.selectedCategory(),
        diet: current.diet,
        date: current.date,
        sort: current.sort,
        ...priceRange(current.price),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (requestId !== this.requestId) {
            return;
          }
          this.recipes.update((items) => (initial ? res.recipes : [...items, ...res.recipes]));
          this.total.set(res.total);
          this.hasMore.set(res.hasMore);
          this.loading.set(false);
          this.loadingMore.set(false);
        },
        error: () => {
          if (requestId !== this.requestId) {
            return;
          }
          this.error.set('Unable to load recipes.');
          this.loading.set(false);
          this.loadingMore.set(false);
        },
      });
  }

  private setupObserver(): void {
    const el = this.sentinel()?.nativeElement;
    if (!el) {
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || this.loading() || this.loadingMore() || !this.hasMore()) {
          return;
        }
        this.page += 1;
        this.load(false);
      },
      { rootMargin: '240px 0px' }
    );

    this.observer.observe(el);
    this.destroyRef.onDestroy(() => this.observer?.disconnect());
  }
}
