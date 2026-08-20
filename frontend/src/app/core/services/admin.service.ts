import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { AnalyticsPayload, ChecklistRecord, PendingSale, WorkerAccount } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  readonly pendingSales = signal(0);
  readonly pendingWorkers = signal(0);
  readonly checklistCount = signal(0);

  loadBadges() {
    return this.http.get<{ pendingSales: number; pendingWorkers: number; checklistCount?: number }>('/api/admin/badges').pipe(
      tap((res) => {
        this.pendingSales.set(res.pendingSales);
        this.pendingWorkers.set(res.pendingWorkers);
        this.checklistCount.set(res.checklistCount ?? 0);
      })
    );
  }

  workers() {
    return this.http.get<{ workers: WorkerAccount[] }>('/api/admin/workers').pipe(
      tap(() => this.loadBadges().subscribe({ error: () => undefined }))
    );
  }

  updateWorker(id: string, action: 'approve' | 'reject' | 'deactivate') {
    return this.http.patch<{ worker: WorkerAccount }>(`/api/admin/workers/${id}`, { action }).pipe(
      tap(() => this.loadBadges().subscribe({ error: () => undefined }))
    );
  }

  analytics(period: string, from = '', to = '') {
    let params = new HttpParams().set('period', period);
    if (period === 'custom' && from && to) {
      params = params.set('from', from).set('to', to);
    }
    return this.http.get<AnalyticsPayload>('/api/admin/analytics', { params });
  }

  resetAnalytics(email: string, password: string) {
    return this.http.post<{ message: string; deleted: number }>('/api/admin/analytics/reset', { email, password }).pipe(
      tap(() => this.loadBadges().subscribe({ error: () => undefined }))
    );
  }

  pendingSalesList() {
    return this.http.get<{ sales: PendingSale[] }>('/api/admin/sales').pipe(
      tap((res) => this.pendingSales.set(res.sales.length))
    );
  }

  reviewSale(id: string, action: 'verify' | 'reject') {
    return this.http.patch<{ sale: { id: string; status: string } }>(`/api/admin/sales/${id}`, { action }).pipe(
      tap(() => this.loadBadges().subscribe({ error: () => undefined }))
    );
  }

  checklists() {
    return this.http.get<{ checklists: ChecklistRecord[] }>('/api/admin/checklists').pipe(
      tap(() => this.loadBadges().subscribe({ error: () => undefined }))
    );
  }

  resetChecklists(email: string, password: string) {
    return this.http.post<{ message: string; deleted: number }>('/api/admin/checklists/reset', { email, password }).pipe(
      tap(() => this.loadBadges().subscribe({ error: () => undefined }))
    );
  }
}
