import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { KitchenStation, RecipeCategory, RecipeDetail, RecipeListItem, RecipeListResponse, RecipeQuery } from '../models/recipe.model';
import { RecipeWritePayload } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class RecipeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/recipes';

  list(query: RecipeQuery): Observable<RecipeListResponse> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 1))
      .set('limit', String(query.limit ?? 20));

    if (query.search && query.search.trim().length >= 1) {
      params = params.set('search', query.search.trim());
    }

    if (query.category && query.category !== 'all') {
      params = params.set('category', query.category);
    }

    if (query.diet && query.diet !== 'all') {
      params = params.set('diet', query.diet);
    }

    if (query.minPrice != null) {
      params = params.set('minPrice', String(query.minPrice));
    }

    if (query.maxPrice != null) {
      params = params.set('maxPrice', String(query.maxPrice));
    }

    if (query.date && query.date !== 'all') {
      params = params.set('date', query.date);
    }

    if (query.sort && query.sort !== 'name_asc') {
      params = params.set('sort', query.sort);
    }

    return this.http.get<RecipeListResponse>(this.baseUrl, { params });
  }

  categories(): Observable<{ categories: RecipeCategory[] }> {
    return this.http.get<{ categories: RecipeCategory[] }>(`${this.baseUrl}/categories`);
  }

  getById(id: string): Observable<RecipeDetail> {
    return this.http.get<RecipeDetail>(`${this.baseUrl}/${id}`);
  }

  kitchenMethods(): Observable<{ stations: KitchenStation[] }> {
    return this.http.get<{ stations: KitchenStation[] }>('/api/kitchen/methods');
  }

  submitChecklist(payload: {
    sectionId: string;
    items: { id: string; label: string; detail?: string; checked: boolean }[];
  }) {
    return this.http.post<{ message: string }>('/api/kitchen/checklists', payload);
  }

  create(payload: RecipeWritePayload) {
    return this.http.post<{ recipe: RecipeListItem }>(this.baseUrl, payload);
  }

  update(id: string, payload: RecipeWritePayload) {
    return this.http.put<{ recipe: RecipeListItem }>(`${this.baseUrl}/${id}`, payload);
  }

  remove(id: string) {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/${id}`);
  }
}
