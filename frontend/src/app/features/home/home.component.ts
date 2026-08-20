import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { HomeMenuBoard, HomeStation } from '../../core/models/home.model';
import { AuthService } from '../../core/services/auth.service';
import { HomeService } from '../../core/services/home.service';
import { resolveApiUrl } from '../../core/utils/api-url';
import { formatCategory } from '../../core/utils/recipe-format';

interface WorkflowStep {
  number: number;
  title: string;
  description: string;
  icon: 'prepare' | 'cook' | 'assemble' | 'serve';
}

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly home = inject(HomeService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly formatCategory = formatCategory;
  protected readonly resolveApiUrl = resolveApiUrl;
  protected readonly loggedIn = this.auth.isLoggedIn;
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly recipeCount = signal(0);
  protected readonly vegCount = signal(0);
  protected readonly nonVegCount = signal(0);
  protected readonly stationCount = signal(0);
  protected readonly stations = signal<HomeStation[]>([]);
  protected readonly boards = signal<HomeMenuBoard[]>([]);
  protected readonly failedImages = signal<Record<string, boolean>>({});

  protected readonly workflowSteps: WorkflowStep[] = [
    {
      number: 1,
      title: 'Prepare',
      description: 'Measure, chop, and stage ingredients before the ticket lands.',
      icon: 'prepare',
    },
    {
      number: 2,
      title: 'Cook',
      description: 'Follow house timings and heat so every batch comes out the same.',
      icon: 'cook',
    },
    {
      number: 3,
      title: 'Assemble',
      description: 'Build, wrap, and plate to café style at the pass.',
      icon: 'assemble',
    },
    {
      number: 4,
      title: 'Serve',
      description: 'Final check, then hand off for pickup or the café floor.',
      icon: 'serve',
    },
  ];

  constructor() {
    afterNextRender(() => this.load());
  }

  retry(): void {
    this.load();
  }

  onImageError(id: string): void {
    this.failedImages.update((current) => ({ ...current, [id]: true }));
  }

  stationGlyph(category: string): string {
    switch (this.stationKind(category)) {
      case 'pizza':
        return '🍕';
      case 'burger':
        return '🍔';
      case 'sandwich':
        return '🥪';
      case 'pasta':
        return '🍝';
      case 'salad':
        return '🥗';
      case 'coffee':
        return '☕';
      case 'drink':
        return '🥤';
      case 'wrap':
        return '🌯';
      case 'dessert':
        return '🍰';
      case 'fries':
        return '🍟';
      case 'egg':
        return '🍳';
      default:
        return '🍽️';
    }
  }

  stationKind(category: string): string {
    const value = category.toLowerCase();
    if (value.includes('pizza')) return 'pizza';
    if (value.includes('burger')) return 'burger';
    if (value.includes('sandwich')) return 'sandwich';
    if (value.includes('pasta')) return 'pasta';
    if (value.includes('salad')) return 'salad';
    if (value.includes('egg')) return 'egg';
    if (value.includes('fries')) return 'fries';
    if (value.includes('tea') || value.includes('coffee') || value.includes('espresso') || value.includes('cafe')) {
      return 'coffee';
    }
    if (
      value.includes('shake') ||
      value.includes('mocktail') ||
      value.includes('beverage') ||
      value.includes('drink')
    ) {
      return 'drink';
    }
    if (value.includes('wrap') || value.includes('roll')) return 'wrap';
    if (value.includes('dessert') || value.includes('cake') || value.includes('sweet') || value.includes('ice')) {
      return 'dessert';
    }
    return 'plate';
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.home
      .snapshot()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.recipeCount.set(data.recipeCount ?? 0);
          this.vegCount.set(data.vegCount ?? 0);
          this.nonVegCount.set(data.nonVegCount ?? 0);
          this.stationCount.set(data.stationCount ?? data.stations?.length ?? 0);
          this.stations.set(data.stations ?? []);
          this.boards.set([
            {
              key: 'featured',
              kicker: 'House edit',
              title: 'Featured recipes',
              intro: 'A calm spread from the pizza, salad, coffee, and burger lines.',
              tone: 'featured',
              items: data.featured ?? [],
            },
            {
              key: 'popular',
              kicker: 'On the floor',
              title: 'Popular recipes',
              intro: 'What the café asks for most during service.',
              tone: 'popular',
              items: data.popular ?? [],
            },
            {
              key: 'bestsellers',
              kicker: 'The pass',
              title: 'Bestseller recipes',
              intro: 'The plates that leave the window again and again.',
              tone: 'bestsellers',
              items: data.bestsellers ?? [],
            },
            {
              key: 'specials',
              kicker: 'House pour',
              title: "Café's special recipes",
              intro: 'Tea, pasta, shakes, and cold brew with a café stamp.',
              tone: 'specials',
              items: data.specials ?? [],
            },
          ]);
          this.loading.set(false);
        },
        error: () => {
          this.error.set(true);
          this.loading.set(false);
        },
      });
  }
}
