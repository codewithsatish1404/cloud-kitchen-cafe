import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, map, Observable, of, tap } from 'rxjs';
import { AuthResponse, AuthUser } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly userSignal = signal<AuthUser | null>(null);
  readonly user = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => !!this.userSignal());
  readonly isAdmin = computed(() => this.userSignal()?.role === 'ADMIN');

  restoreSession(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.resolve();
    }

    return firstValueFrom(
      this.http.get<{ user: AuthUser }>('/api/auth/me').pipe(
        tap((res) => this.userSignal.set(res.user)),
        map(() => undefined),
        catchError(() => {
          this.userSignal.set(null);
          return of(undefined);
        })
      )
    );
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, password }).pipe(
      tap((res) => this.userSignal.set(res.user))
    );
  }

  register(name: string, email: string, password: string) {
    return this.http.post<{ message: string }>('/api/auth/register', { name, email, password });
  }

  refreshAccess(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/refresh', {}).pipe(
      tap((res) => this.userSignal.set(res.user))
    );
  }

  logout(): void {
    this.http.post('/api/auth/logout', {}).subscribe({ error: () => undefined });
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  clearSession(): void {
    this.userSignal.set(null);
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<{ message: string }>('/api/auth/change-password', {
      currentPassword,
      newPassword,
    });
  }
}
