import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { RecipeCategory, RecipeListItem } from '../../core/models/recipe.model';
import { RecipeService } from '../../core/services/recipe.service';
import { resolveApiUrl } from '../../core/utils/api-url';
import { formatCategory, formatPrice } from '../../core/utils/recipe-format';

@Component({
  selector: 'app-admin-recipes',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './admin-recipes.component.html',
  styleUrl: './admin-shared.scss',
})
export class AdminRecipesComponent implements OnInit {
  private readonly recipesApi = inject(RecipeService);
  protected readonly formatCategory = formatCategory;
  protected readonly formatPrice = formatPrice;
  protected readonly resolveApiUrl = resolveApiUrl;
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly recipes = signal<RecipeListItem[]>([]);
  protected readonly categories = signal<RecipeCategory[]>([]);
  protected readonly category = signal('all');
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly deletingId = signal<string | null>(null);
  private readonly limit = 12;

  ngOnInit(): void {
    this.recipesApi.categories().subscribe({
      next: (res) => this.categories.set(res.categories),
      error: () => undefined,
    });
    this.search.valueChanges.pipe(debounceTime(250), distinctUntilChanged()).subscribe(() => {
      this.page.set(1);
      this.load();
    });
    this.load();
  }

  setCategory(value: string): void {
    this.category.set(value);
    this.page.set(1);
    this.load();
  }

  pages(): number {
    return Math.max(1, Math.ceil(this.total() / this.limit));
  }

  go(page: number): void {
    this.page.set(Math.min(this.pages(), Math.max(1, page)));
    this.load();
  }

  load(): void {
    this.recipesApi
      .list({
        page: this.page(),
        limit: this.limit,
        search: this.search.value.trim(),
        category: this.category(),
      })
      .subscribe({
        next: (res) => {
          this.recipes.set(res.recipes);
          this.total.set(res.total);
        },
        error: () => this.error.set('Unable to load recipes.'),
      });
  }

  confirmDelete(id: string): void {
    this.deletingId.set(id);
  }

  cancelDelete(): void {
    this.deletingId.set(null);
  }

  deleteRecipe(): void {
    const id = this.deletingId();
    if (!id) {
      return;
    }
    this.recipesApi.remove(id).subscribe({
      next: () => {
        this.message.set('Recipe deleted.');
        this.deletingId.set(null);
        this.load();
      },
      error: () => {
        this.error.set('Unable to delete this recipe.');
        this.deletingId.set(null);
      },
    });
  }
}
