import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./paginas/inicio').then(m => m.Inicio), title: 'Vertex Math Verify Studio' },
  { path: 'explorar', loadComponent: () => import('./paginas/explorar').then(m => m.Explorar), title: 'Explorar · Vertex Math Verify' },
  { path: 'familia/:numero', loadComponent: () => import('./paginas/ficha').then(m => m.Ficha), title: 'Resultado · Vertex Math Verify' },
  { path: 'agente', loadComponent: () => import('./paginas/agente').then(m => m.Agente), title: 'Agente · Vertex Math Verify' },
  { path: 'matematicos', loadComponent: () => import('./paginas/matematicos').then(m => m.Matematicos), title: 'Matemáticos · Vertex Math Verify' },
  { path: 'revisar/:reto', loadComponent: () => import('./paginas/revisar').then(m => m.Revisar), title: 'Revisar · Vertex Math Verify' },
  { path: 'historial', loadComponent: () => import('./paginas/historial').then(m => m.Historial), title: 'Historial · Vertex Math Verify' },
  { path: '**', redirectTo: '' },
];
