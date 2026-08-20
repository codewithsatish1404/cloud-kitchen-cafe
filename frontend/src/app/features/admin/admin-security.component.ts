import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../../core/utils/password-policy';

@Component({
  selector: 'app-admin-security',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-security.component.html',
  styleUrl: './admin-shared.scss',
})
export class AdminSecurityComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  protected readonly showCurrent = signal(false);
  protected readonly showNew = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly policy = PASSWORD_POLICY_MESSAGE;

  protected readonly form = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required, Validators.maxLength(128)]],
    newPassword: ['', [Validators.required, Validators.maxLength(128)]],
    confirmPassword: ['', [Validators.required, Validators.maxLength(128)]],
  });

  submit(): void {
    this.error.set('');
    this.message.set('');
    const { currentPassword, newPassword, confirmPassword } = this.form.getRawValue();
    if (!currentPassword) {
      this.form.markAllAsTouched();
      return;
    }
    if (!isStrongPassword(newPassword)) {
      this.error.set(PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      this.error.set('New password and confirmation do not match.');
      return;
    }

    this.loading.set(true);
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.form.reset({ currentPassword: '', newPassword: '', confirmPassword: '' });
        this.auth.clearSession();
        this.message.set(res.message);
        setTimeout(() => void this.router.navigate(['/login']), 800);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(err.error?.message || 'Unable to change password.');
      },
    });
  }
}
