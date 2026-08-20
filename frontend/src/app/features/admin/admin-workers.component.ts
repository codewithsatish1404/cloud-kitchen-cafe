import { Component, inject, OnInit, signal } from '@angular/core';
import { WorkerAccount } from '../../core/models/auth.model';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-workers',
  templateUrl: './admin-workers.component.html',
  styleUrl: './admin-shared.scss',
})
export class AdminWorkersComponent implements OnInit {
  private readonly admin = inject(AdminService);
  protected readonly workers = signal<WorkerAccount[]>([]);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  pending(): WorkerAccount[] {
    return this.workers().filter((worker) => worker.status === 'PENDING');
  }

  active(): WorkerAccount[] {
    return this.workers().filter((worker) => worker.status === 'ACTIVE');
  }

  other(): WorkerAccount[] {
    return this.workers().filter((worker) => worker.status === 'REJECTED');
  }

  load(): void {
    this.admin.workers().subscribe({
      next: (res) => this.workers.set(res.workers.filter((worker) => worker.status !== 'DEACTIVATED')),
      error: () => this.error.set('Unable to load workers.'),
    });
  }

  update(id: string, action: 'approve' | 'reject' | 'deactivate'): void {
    if (action === 'deactivate') {
      this.workers.update((list) => list.filter((worker) => worker.id !== id));
    }
    this.admin.updateWorker(id, action).subscribe({
      next: () => this.load(),
      error: () => {
        this.error.set('Unable to update worker.');
        this.load();
      },
    });
  }
}
