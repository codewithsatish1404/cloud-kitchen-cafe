import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  admin?: boolean;
  auth?: boolean;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  private readonly auth = inject(AuthService);
  protected readonly menuOpen = signal(false);
  protected readonly loggedIn = this.auth.isLoggedIn;
  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly userName = computed(() => this.auth.user()?.name ?? '');

  protected readonly navItems: NavItem[] = [
    { label: 'Home', path: '/home', icon: 'home' },
    { label: 'Recipes', path: '/recipes', icon: 'recipes', auth: true },
    { label: 'Kitchen Setup', path: '/kitchen-setup', icon: 'kitchen', auth: true },
    { label: 'Admin', path: '/admin', icon: 'admin', admin: true },
  ];

  protected readonly userInitial = computed(() => {
    const name = this.userName().trim();
    return name ? name.charAt(0).toUpperCase() : 'U';
  });

  visibleItems(): NavItem[] {
    return this.navItems.filter(
      (item) =>
        (!item.admin || this.isAdmin()) && (!item.auth || this.loggedIn())
    );
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
  }
}
