import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, AuthUser } from '../models/auth.model';

const ACCESS_KEY = 'ck_access_token';
const REFRESH_KEY = 'ck_refresh_token';
const USER_KEY = 'ck_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly userSignal = signal<AuthUser | null>(readUser());
  readonly user = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => !!this.userSignal());
  readonly isAdmin = computed(() => this.userSignal()?.role === 'ADMIN');

  accessToken(): string {
    return sessionStorage.getItem(ACCESS_KEY) ?? '';
  }

  refreshToken(): string {
    return sessionStorage.getItem(REFRESH_KEY) ?? '';
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, password }).pipe(tap((res) => this.store(res)));
  }

  register(name: string, email: string, password: string) {
    return this.http.post<{ message: string }>('/api/auth/register', { name, email, password });
  }

  refreshAccess(): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/refresh', { refreshToken: this.refreshToken() })
      .pipe(tap((res) => this.store(res)));
  }

  logout(): void {
    const refreshToken = this.refreshToken();
    if (this.accessToken()) {
      this.http.post('/api/auth/logout', { refreshToken }).subscribe({ error: () => undefined });
    }
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  clearSession(): void {
    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
    sessionStorage.removeItem(USER_KEY);
    this.userSignal.set(null);
  }

  private store(res: AuthResponse): void {
    sessionStorage.setItem(ACCESS_KEY, res.accessToken);
    sessionStorage.setItem(REFRESH_KEY, res.refreshToken);
    sessionStorage.setItem(USER_KEY, JSON.stringify(res.user));
    this.userSignal.set(res.user);
  }
}

function readUser(): AuthUser | null {
  try {
    if (typeof sessionStorage === 'undefined') {
      return null;
    }
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}
