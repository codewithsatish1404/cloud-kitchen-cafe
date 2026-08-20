import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, EMPTY, map, switchMap } from 'rxjs';
import { RecipeDetail } from '../../core/models/recipe.model';
import { RecipeService } from '../../core/services/recipe.service';
import { resolveApiUrl } from '../../core/utils/api-url';
import { formatCategory, formatPrice } from '../../core/utils/recipe-format';

@Component({
  selector: 'app-recipe-detail',
  imports: [RouterLink],
  templateUrl: './recipe-detail.component.html',
  styleUrl: './recipe-detail.component.scss',
})
export class RecipeDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly recipeService = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly formatCategory = formatCategory;
  protected readonly formatPrice = formatPrice;
  protected readonly resolveApiUrl = resolveApiUrl;

  protected readonly recipe = signal<RecipeDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly error = signal('');
  protected imageFailed = false;

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        switchMap((id) => {
          this.loading.set(true);
          this.error.set('');
          this.notFound.set(false);
          this.recipe.set(null);
          this.imageFailed = false;
          return this.recipeService.getById(id ?? '').pipe(
            catchError((err: HttpErrorResponse) => {
              this.loading.set(false);
              if (err.status === 404) {
                this.notFound.set(true);
              } else {
                this.error.set('Could not load this recipe. Please try again.');
              }
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((recipe) => {
        this.recipe.set(recipe);
        this.loading.set(false);
      });
  }

  onImageError(): void {
    this.imageFailed = true;
  }

  hasBuildSection(item: RecipeDetail): boolean {
    return Boolean(
      item.assemblyWorkflow.length ||
        item.sauceProcess ||
        item.fillingProcess ||
        item.recipeSauce ||
        item.recipeFilling
    );
  }
}
