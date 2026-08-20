import { Component, inject, OnInit, signal } from '@angular/core';
import { PendingSale } from '../../core/models/auth.model';
import { AdminService } from '../../core/services/admin.service';
import { resolveApiUrl } from '../../core/utils/api-url';
import { formatCategory, formatPrice } from '../../core/utils/recipe-format';

@Component({
  selector: 'app-sale-verify',
  templateUrl: './sale-verify.component.html',
  styleUrl: './admin-shared.scss',
})
export class SaleVerifyComponent implements OnInit {
  private readonly admin = inject(AdminService);
  protected readonly formatCategory = formatCategory;
  protected readonly formatPrice = formatPrice;
  protected readonly resolveApiUrl = resolveApiUrl;
  protected readonly sales = signal<PendingSale[]>([]);
  protected readonly message = signal('');
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.admin.pendingSalesList().subscribe({
      next: (res) => this.sales.set(res.sales),
      error: () => this.error.set('Unable to load pending sales.'),
    });
  }

  review(id: string, action: 'verify' | 'reject'): void {
    this.admin.reviewSale(id, action).subscribe({
      next: () => {
        this.message.set(action === 'verify' ? 'Sale verified.' : 'Sale rejected.');
        this.load();
      },
      error: () => this.error.set('Unable to update this sale.'),
    });
  }
}
