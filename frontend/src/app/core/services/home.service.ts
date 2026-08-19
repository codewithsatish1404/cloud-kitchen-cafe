import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HomeSnapshot } from '../models/home.model';

@Injectable({ providedIn: 'root' })
export class HomeService {
  private readonly http = inject(HttpClient);

  snapshot(): Observable<HomeSnapshot> {
    return this.http.get<HomeSnapshot>('/api/home/snapshot');
  }
}
