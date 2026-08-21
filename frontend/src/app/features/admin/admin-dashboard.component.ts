import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AnalyticsPayload } from '../../core/models/auth.model';
import { AdminService } from '../../core/services/admin.service';
import { resolveApiUrl } from '../../core/utils/api-url';
import { formatCategory, formatPrice, formatQtyPrice } from '../../core/utils/recipe-format';

const RANGES = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '3m', label: '3 Months' },
  { id: '6m', label: '6 Months' },
  { id: '1y', label: '1 Year' },
  { id: 'custom', label: 'Custom' },
];

const DONUT_COLORS = ['#6f4e37', '#c9952c', '#d4a574', '#5c3d2e', '#8b6914', '#a67c52', '#4a7c59', '#a63d3d'];

@Component({
  selector: 'app-admin-dashboard',
  imports: [FormsModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-shared.scss',
})
export class AdminDashboardComponent implements OnInit {
  private readonly admin = inject(AdminService);

  protected readonly formatCategory = formatCategory;
  protected readonly formatPrice = formatPrice;
  protected readonly formatQtyPrice = formatQtyPrice;
  protected readonly resolveApiUrl = resolveApiUrl;
  protected readonly ranges = RANGES;
  protected readonly soldGrains = ['daily', 'weekly', 'monthly'] as const;
  protected readonly period = signal('today');
  protected readonly from = signal(this.isoDate(new Date()));
  protected readonly to = signal(this.isoDate(new Date()));
  protected readonly data = signal<AnalyticsPayload | null>(null);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly resetOpen = signal(false);
  protected readonly resetEmail = signal('');
  protected readonly resetPassword = signal('');
  protected readonly resetSaving = signal(false);

  protected readonly salesChart = computed(() => {
    const series = this.data()?.series ?? [];
    const width = Math.max(640, series.length * 56);
    const height = 240;
    const padX = 36;
    const padY = 28;
    const chartH = height - padY * 2;
    const max = Math.max(1, ...series.map((point) => point.revenue));
    const step = series.length ? (width - padX * 2) / series.length : width;
    const points = series.map((point, index) => {
      const x = padX + step * index + step / 2;
      const y = height - padY - (point.revenue / max) * chartH;
      return { ...point, x, y };
    });
    const line = points.map((point) => `${point.x},${point.y}`).join(' ');
    const area = points.length
      ? `M ${points[0].x},${height - padY} ${points.map((point) => `L ${point.x},${point.y}`).join(' ')} L ${points[points.length - 1].x},${height - padY} Z`
      : '';
    return { width, height, points, line, area, base: height - padY };
  });

  protected readonly donut = computed(() => {
    const rows = this.data()?.categoryPerformance ?? [];
    const circ = 2 * Math.PI * 42;
    let offset = 0;
    return rows.map((row, index) => {
      const dash = (row.percent / 100) * circ;
      const item = {
        ...row,
        color: DONUT_COLORS[index % DONUT_COLORS.length],
        dasharray: `${dash} ${circ}`,
        dashoffset: -offset,
      };
      offset += dash;
      return item;
    });
  });

  protected readonly peakMax = computed(() =>
    Math.max(1, ...(this.data()?.peakHours.map((row) => row.orders) ?? [1]))
  );

  showSoldDetail(): boolean {
    return this.period() === 'today' || (this.period() === 'custom' && this.from() === this.to());
  }

  private customDays(): number {
    const start = new Date(this.from());
    const end = new Date(this.to());
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return 1;
    }
    return Math.max(1, Math.round(Math.abs(end.getTime() - start.getTime()) / 86400000) + 1);
  }

  showSoldGrain(grain: 'daily' | 'weekly' | 'monthly'): boolean {
    if (this.showSoldDetail()) {
      return false;
    }
    const period = this.period();
    const days = this.customDays();
    if (grain === 'daily') {
      return period === '7d' || (period === 'custom' && days <= 8);
    }
    if (grain === 'weekly') {
      return period === '7d' || period === '30d' || (period === 'custom' && days <= 92);
    }
    return period === '30d' || period === '3m' || period === '6m' || period === '1y' || (period === 'custom' && days > 21);
  }

  ngOnInit(): void {
    this.load();
  }

  setPeriod(id: string): void {
    this.period.set(id);
    if (id !== 'custom') {
      this.load();
    }
  }

  applyCustom(): void {
    this.period.set('custom');
    this.load();
  }

  load(): void {
    this.error.set('');
    this.admin.analytics(this.period(), this.from(), this.to()).subscribe({
      next: (res) => this.data.set(res),
      error: () => this.error.set('Unable to load dashboard.'),
    });
  }

  hasSales(stats: AnalyticsPayload): boolean {
    return stats.orderCount > 0 || stats.totalRevenue > 0;
  }

  showPeak(row: { hour: number; orders: number }): boolean {
    return row.orders > 0 || (row.hour >= 8 && row.hour <= 22);
  }

  formatGrowth(value: number | null | undefined): string {
    if (value == null || !Number.isFinite(value)) {
      return '—';
    }
    const sign = value > 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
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
    this.admin.resetAnalytics(this.resetEmail().trim(), this.resetPassword()).subscribe({
      next: (res) => {
        this.resetSaving.set(false);
        this.resetOpen.set(false);
        this.message.set(res.message);
        this.load();
      },
      error: (err) => {
        this.resetSaving.set(false);
        this.error.set(err.error?.message || 'Unable to reset analytics.');
      },
    });
  }

  private isoDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }
}
