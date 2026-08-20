import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layouts/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'recipes',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/recipes/recipes.component').then((m) => m.RecipesComponent),
      },
      {
        path: 'recipes/:id',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/recipes/recipe-detail.component').then((m) => m.RecipeDetailComponent),
      },
      {
        path: 'kitchen-setup',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/kitchen-setup/kitchen-setup.component').then(
            (m) => m.KitchenSetupComponent
          ),
      },
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./features/auth/register.component').then((m) => m.RegisterComponent),
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/admin-layout.component').then((m) => m.AdminLayoutComponent),
        children: [
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/admin/admin-dashboard.component').then(
                (m) => m.AdminDashboardComponent
              ),
          },
          {
            path: 'sales',
            loadComponent: () =>
              import('./features/admin/sale-verify.component').then((m) => m.SaleVerifyComponent),
          },
          {
            path: 'recipes',
            loadComponent: () =>
              import('./features/admin/admin-recipes.component').then((m) => m.AdminRecipesComponent),
          },
          {
            path: 'recipes/add',
            loadComponent: () =>
              import('./features/admin/recipe-form.component').then((m) => m.RecipeFormComponent),
          },
          {
            path: 'recipes/edit/:id',
            loadComponent: () =>
              import('./features/admin/recipe-form.component').then((m) => m.RecipeFormComponent),
          },
          {
            path: 'workers',
            loadComponent: () =>
              import('./features/admin/admin-workers.component').then((m) => m.AdminWorkersComponent),
          },
          {
            path: 'checklists',
            loadComponent: () =>
              import('./features/admin/admin-checklists.component').then((m) => m.AdminChecklistsComponent),
          },
          {
            path: 'security',
            loadComponent: () =>
              import('./features/admin/admin-security.component').then((m) => m.AdminSecurityComponent),
          },
        ],
      },
      { path: 'Admin', redirectTo: 'admin' },
    ],
  },
  { path: '**', redirectTo: 'home' },
];
