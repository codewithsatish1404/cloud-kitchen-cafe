import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, Observable, shareReplay, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse } from '../models/auth.model';
import { AuthService } from '../services/auth.service';

let refreshInFlight$: Observable<AuthResponse> | null = null;

function resolveApiUrl(url: string): string {
  const base = environment.apiBase.replace(/\/$/, '');
  if (!base || !url.startsWith('/api/')) {
    return url;
  }
  return `${base}${url}`;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.url.startsWith('/api/')) {
    req = req.clone({ url: resolveApiUrl(req.url) });
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const isApi = req.url.startsWith('/api/') || req.url.includes('/api/');
  const isAuthApi = req.url.includes('/api/auth/');
  const skipAuth =
    req.url.includes('/api/auth/login') ||
    req.url.includes('/api/auth/register') ||
    req.url.includes('/api/auth/refresh');
  const token = auth.accessToken();
  let outgoing = req;

  if (isApi && token && !skipAuth) {
    outgoing = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
        'Cache-Control': 'no-store',
      },
    });
  } else if (isAuthApi) {
    outgoing = req.clone({ setHeaders: { 'Cache-Control': 'no-store' } });
  }

  return next(outgoing).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || isAuthApi || !auth.refreshToken()) {
        return throwError(() => error);
      }

      if (!refreshInFlight$) {
        refreshInFlight$ = auth.refreshAccess().pipe(
          shareReplay(1),
          finalize(() => {
            refreshInFlight$ = null;
          })
        );
      }

      return refreshInFlight$.pipe(
        switchMap(() =>
          next(
            req.clone({
              setHeaders: {
                Authorization: `Bearer ${auth.accessToken()}`,
                'Cache-Control': 'no-store',
              },
            })
          )
        ),
        catchError((refreshError) => {
          auth.clearSession();
          void router.navigate(['/login']);
          return throwError(() => refreshError);
        })
      );
    })
  );
};
