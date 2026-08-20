import { Component, DestroyRef, afterNextRender, inject, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="admin-page">
      <div class="container">
        <p class="admin-lead admin-kicker">Owner console</p>
        <h1>Admin</h1>
        <nav class="admin-nav" aria-label="Admin sections">
          <a routerLink="/admin/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/admin/sales" routerLinkActive="active">
            Sale verify
            @if (admin.pendingSales() > 0) {
              <span class="nav-badge">{{ admin.pendingSales() }}</span>
            }
          </a>
          <a routerLink="/admin/recipes" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: false }">Recipes</a>
          <a routerLink="/admin/workers" routerLinkActive="active">
            Workers
            @if (admin.pendingWorkers() > 0) {
              <span class="nav-badge">{{ admin.pendingWorkers() }}</span>
            }
          </a>
          <a routerLink="/admin/checklists" routerLinkActive="active">
            Checklist
            @if (admin.checklistCount() > 0) {
              <span class="nav-badge">{{ admin.checklistCount() }}</span>
            }
          </a>
          <a routerLink="/admin/security" routerLinkActive="active">Security</a>
        </nav>
        <router-outlet />
      </div>
    </div>
  `,
  styleUrl: './admin-shared.scss',
})
export class AdminLayoutComponent implements OnInit {
  protected readonly admin = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const timer = setInterval(() => {
        this.admin.loadBadges().subscribe({ error: () => undefined });
      }, 15000);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  ngOnInit(): void {
    this.admin.loadBadges().subscribe({ error: () => undefined });
  }
}
