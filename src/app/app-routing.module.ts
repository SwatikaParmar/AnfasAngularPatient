import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { environment } from 'src/environments/environment';
import { MaintenanceComponent } from './maintenance/maintenance.component';
import { PrivacyPolicyComponent } from './privacy-policy/privacy-policy.component';

const routes: Routes = [
  { path: 'maintenance', component: MaintenanceComponent },
  { path: 'privacy-policy', component: PrivacyPolicyComponent },

  { path: '', redirectTo: 'login', pathMatch: 'full' },

  // Preserve the existing root-level auth URLs while loading the auth module lazily.
  { path: 'login', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: 'register', redirectTo: 'auth/register', pathMatch: 'full' },
  { path: 'forgot-password', redirectTo: 'auth/forgot-password', pathMatch: 'full' },
  { path: 'otp', redirectTo: 'auth/otp', pathMatch: 'full' },
  { path: 'doctor-login', redirectTo: 'auth/doctor-login', pathMatch: 'full' },

  // Lazy loaded modules
  { path: 'auth', loadChildren: () => import('./pages/auths/auth.module').then(m => m.AuthModule) },
  { path: 'dashboard', loadChildren: () => import('./pages/home/home.module').then(m => m.HomeModule) },
  // HomeRoutingModule historically also exposed its children at the root.
  { path: '', loadChildren: () => import('./pages/home/home.module').then(m => m.HomeModule) },

  // ❌ Do NOT redirect ** to maintenance
  // { path: '**', component: NotFoundComponent }
];


@NgModule({
  imports: [RouterModule.forRoot(routes, !environment.production ? { enableTracing: false, useHash: false, scrollPositionRestoration: 'enabled' } : { scrollPositionRestoration: 'enabled', useHash: false })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
