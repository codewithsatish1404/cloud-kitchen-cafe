import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecipeListItem } from '../../core/models/recipe.model';
import { SalesService } from '../../core/services/sales.service';
import { resolveApiUrl } from '../../core/utils/api-url';
import { formatCategory, formatPrice } from '../../core/utils/recipe-format';

@Component({
  selector: 'app-recipe-card',
  imports: [RouterLink],
  templateUrl: './recipe-card.component.html',
  styleUrl: './recipe-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipeCardComponent {
  private readonly sales = inject(SalesService);
  readonly recipe = input.required<RecipeListItem>();

  protected readonly formatCategory = formatCategory;
  protected readonly formatPrice = formatPrice;
  protected readonly resolveApiUrl = resolveApiUrl;
  protected readonly imageFailed = signal(false);
  protected readonly panelOpen = signal(false);
  protected readonly quantity = signal(1);
  protected readonly size = signal<'regular' | 'large'>('regular');
  protected readonly saving = signal(false);
  protected readonly notice = signal('');

  constructor() {
    effect(() => {
      this.recipe();
      this.imageFailed.set(false);
      this.notice.set('');
    });
  }

  onImageError(): void {
    this.imageFailed.set(true);
  }

  openPanel(): void {
    this.quantity.set(1);
    this.size.set('regular');
    this.notice.set('');
    this.panelOpen.set(true);
  }

  closePanel(): void {
    this.panelOpen.set(false);
    this.saving.set(false);
  }

  bump(delta: number): void {
    this.quantity.update((value) => Math.min(999, Math.max(1, value + delta)));
  }

  unitPrice(): number | null {
    const item = this.recipe();
    if (this.size() === 'large') {
      return item.prices?.large ?? item.price;
    }
    return item.prices?.regular ?? item.price;
  }

  confirm(action: 'add' | 'remove'): void {
    this.saving.set(true);
    this.notice.set('');
    this.sales
      .submit({
        recipeId: this.recipe().id,
        quantity: this.quantity(),
        action,
        size: this.size(),
      })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.notice.set(res.message || 'Sent for admin verification.');
          setTimeout(() => this.closePanel(), 900);
        },
        error: (err) => {
          this.saving.set(false);
          this.notice.set(err.error?.message || 'Unable to submit sale.');
        },
      });
  }
}
