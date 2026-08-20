import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, Observable, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthResponse } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { resolveApiUrl } from '../utils/api-url';

let refreshInFlight$: Observable<AuthResponse> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.url.startsWith('/api/')) {
    req = req.clone({ url: resolveApiUrl(req.url) });
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const isApi = req.url.startsWith('/api/') || req.url.includes('/api/');
  const isRefresh = req.url.includes('/api/auth/refresh');
  const skipRefresh =
    req.url.includes('/api/auth/login') ||
    req.url.includes('/api/auth/register') ||
    isRefresh;
  let outgoing = req;

  if (isApi) {
    outgoing = req.clone({
      withCredentials: true,
      setHeaders: { 'Cache-Control': 'no-store' },
    });
  }

  return next(outgoing).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || skipRefresh) {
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
        switchMap(() => next(outgoing.clone({ withCredentials: true }))),
        catchError((refreshError) => {
          auth.clearSession();
          if (!req.url.includes('/api/auth/me')) {
            void router.navigate(['/login']);
          }
          return throwError(() => refreshError);
        })
      );
    })
  );
};
