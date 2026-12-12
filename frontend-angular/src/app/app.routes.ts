import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Reportar incidencia · Meteoro IA',
    loadComponent: () => import('./features/citizen-report/report-page').then((m) => m.ReportPage),
  },
  {
    path: 'seguimiento',
    title: 'Seguir mi reporte · Meteoro IA',
    loadComponent: () => import('./features/tracking/tracking-page').then((m) => m.TrackingPage),
  },
  {
    path: 'seguimiento/:code',
    title: 'Seguir mi reporte · Meteoro IA',
    loadComponent: () => import('./features/tracking/tracking-page').then((m) => m.TrackingPage),
  },
  {
    path: 'panel',
    title: 'Panel de revisión · Meteoro IA',
    loadComponent: () => import('./features/admin/admin-page').then((m) => m.AdminPage),
  },
  { path: '**', redirectTo: '' },
];
