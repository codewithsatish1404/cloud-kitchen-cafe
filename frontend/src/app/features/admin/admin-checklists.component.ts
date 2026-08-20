import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChecklistRecord } from '../../core/models/auth.model';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-checklists',
  imports: [FormsModule],
  templateUrl: './admin-checklists.component.html',
  styleUrl: './admin-shared.scss',
})
export class AdminChecklistsComponent implements OnInit {
  private readonly admin = inject(AdminService);
  protected readonly records = signal<ChecklistRecord[]>([]);
  protected readonly openId = signal('');
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly resetOpen = signal(false);
  protected readonly resetEmail = signal('');
  protected readonly resetPassword = signal('');
  protected readonly resetSaving = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.admin.checklists().subscribe({
      next: (res) => this.records.set(res.checklists),
      error: () => this.error.set('Unable to load checklist records.'),
    });
  }

  toggle(id: string): void {
    this.openId.update((current) => (current === id ? '' : id));
  }

  formatWhen(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '—';
    }
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  }

  openReset(): void {
    this.resetEmail.set('');
    this.resetPassword.set('');
    this.resetOpen.set(true);
  }

  closeReset(): void {
    this.resetOpen.set(false);
    this.resetSaving.set(false);
  }

  confirmReset(): void {
    if (!this.resetEmail().trim() || !this.resetPassword()) {
      this.error.set('Enter admin email/username and password.');
      return;
    }
    this.resetSaving.set(true);
    this.admin.resetChecklists(this.resetEmail().trim(), this.resetPassword()).subscribe({
      next: (res) => {
        this.resetSaving.set(false);
        this.resetOpen.set(false);
        this.message.set(res.message);
        this.load();
      },
      error: (err) => {
        this.resetSaving.set(false);
        this.error.set(err.error?.message || 'Unable to reset checklists.');
      },
    });
  }
}
