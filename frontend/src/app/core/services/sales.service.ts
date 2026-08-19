import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SalesService {
  private readonly http = inject(HttpClient);

  submit(payload: { recipeId: string; quantity: number; action: 'add' | 'remove'; size: 'regular' | 'large' }) {
    return this.http.post<{ message: string }>('/api/sales', payload);
  }
}
