import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RecipeWritePayload } from '../../core/models/auth.model';
import { RecipeCategory } from '../../core/models/recipe.model';
import { RecipeService } from '../../core/services/recipe.service';
import { resolveApiUrl } from '../../core/utils/api-url';
import { formatCategory } from '../../core/utils/recipe-format';

@Component({
  selector: 'app-recipe-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './recipe-form.component.html',
  styleUrl: './admin-shared.scss',
})
export class RecipeFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly recipes = inject(RecipeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly formatCategory = formatCategory;
  protected readonly resolveApiUrl = resolveApiUrl;
  protected readonly categories = signal<RecipeCategory[]>([]);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly id = signal<string | null>(null);
  protected readonly preview = signal('');

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    category: ['', Validators.required],
    description: ['', [Validators.required, Validators.minLength(4)]],
    priceRegular: [0, [Validators.required, Validators.min(0)]],
    priceLarge: [null as number | null],
    prepTime: ['', Validators.required],
    cookTime: ['', Validators.required],
    serving: [1, [Validators.required, Validators.min(1)]],
    isVeg: [true, Validators.required],
    ingredients: ['', Validators.required],
    preparation: ['', Validators.required],
    note: [''],
    sauce: [''],
    filling: [''],
    image: [''],
  });

  ngOnInit(): void {
    this.recipes.categories().subscribe({
      next: (res) => this.categories.set(res.categories),
      error: () => undefined,
    });

    const id = this.route.snapshot.paramMap.get('id');
    this.id.set(id);
    if (!id) {
      return;
    }

    this.recipes.getById(id).subscribe({
      next: (recipe) => {
        this.form.patchValue({
          name: recipe.name,
          category: recipe.category,
          description: recipe.description,
          priceRegular: recipe.prices?.regular ?? recipe.price ?? 0,
          priceLarge: recipe.prices?.large ?? null,
          prepTime: recipe.prepTime,
          cookTime: recipe.cookTime,
          serving: recipe.serving,
          isVeg: recipe.isVeg,
          ingredients: recipe.ingredients.join('\n'),
          preparation: recipe.preparation.join('\n'),
          note: recipe.note,
          sauce: recipe.recipeSauce || recipe.sources?.sauce || '',
          filling: recipe.recipeFilling || recipe.sources?.filling || '',
        });
        if (recipe.hasImage) {
          this.preview.set(recipe.imageUrl);
        }
      },
      error: () => this.error.set('Unable to load this recipe.'),
    });
  }

  isPizza(): boolean {
    return this.form.controls.category.value.toLowerCase() === 'pizza';
  }

  onFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? '');
      this.form.controls.image.setValue(value);
      this.preview.set(value);
    };
    reader.readAsDataURL(file);
  }

  submit(): void {
    this.error.set('');
    this.message.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const raw = this.form.getRawValue();
    const payload: RecipeWritePayload = {
      name: raw.name,
      category: raw.category,
      description: raw.description,
      priceRegular: Number(raw.priceRegular),
      priceLarge: this.isPizza() ? Number(raw.priceLarge) : null,
      prepTime: raw.prepTime,
      cookTime: raw.cookTime,
      serving: Number(raw.serving),
      isVeg: raw.isVeg,
      ingredients: raw.ingredients,
      preparation: raw.preparation,
      note: raw.note,
      sauce: raw.sauce,
      filling: raw.filling,
      image: raw.image || undefined,
    };

    const request = this.id()
      ? this.recipes.update(this.id() as string, payload)
      : this.recipes.create(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.message.set(this.id() ? 'Recipe updated.' : 'Recipe added.');
        void this.router.navigate(['/admin/recipes']);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(err.error?.message || 'Unable to save recipe.');
      },
    });
  }
}
