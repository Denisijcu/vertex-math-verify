import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Api, VEREDICTO, Verificacion } from '../api';
import { I18n } from '../i18n';
import { Puertas } from '../puertas';

@Component({
  selector: 'vm-historial',
  imports: [RouterLink, DatePipe, MatProgressBarModule, Puertas],
  template: `
    <h1>{{ i18n.t('h1Historial') }}</h1>
    <p class="vm-suave">{{ i18n.t('historialP') }}</p>
    @if (error()) { <p class="aviso" role="alert">{{ error() }}</p> }
    @if (cargando()) { <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.t('cargando')" /> }
    @if (!cargando() && !error() && !ultimos().length) {
      <div class="vm-hoja vacio"><p>{{ i18n.t('vacioHistorial1') }} <a routerLink="/explorar">{{ i18n.t('navExplorar') }}</a> {{ i18n.t('vacioHistorial2') }}</p></div>
    }
    <ul class="lista">
      @for (v of ultimos(); track v.reto) {
        <li class="vm-hoja fila">
          <div class="izq">
            <span class="mono nombre">{{ v.reto }}</span>
            <span class="veredicto" [attr.data-color]="VEREDICTO[v.veredicto]?.color">{{ i18n.veredicto(v.veredicto) }}</span>
            <span class="vm-suave fecha">{{ v.fin | date: 'd MMM y, h:mm a' : undefined : i18n.idioma() }} · {{ duracion(v) }}</span>
          </div>
          <vm-puertas [verificacion]="v" [compacta]="true" [titulo]="v.reto" />
        </li>
      }
    </ul>
  `,
  styles: `
    .aviso { background: #fbe9e8; border-left: 4px solid var(--vm-rojo); padding: 10px 14px; }
    .vacio { padding: 18px 20px; }
    .lista { list-style: none; padding: 0; margin: 16px 0 0; display: grid; gap: 8px; }
    .fila { display: grid; grid-template-columns: minmax(220px, 1fr) minmax(300px, 1.2fr); gap: 20px; align-items: center; padding: 14px 18px; }
    .izq { display: flex; flex-direction: column; gap: 2px; }
    .nombre { font-weight: 500; }
    .veredicto { font-weight: 600; font-size: 0.92rem; }
    .veredicto[data-color='verde'] { color: var(--vm-verde); }
    .veredicto[data-color='rojo'] { color: var(--vm-rojo); }
    .veredicto[data-color='amarillo'] { color: var(--vm-ambar); }
    .fecha { font-size: 0.82rem; }
    @media (max-width: 720px) { .fila { grid-template-columns: 1fr; } }
  `,
})
export class Historial {
  private api = inject(Api);
  protected i18n = inject(I18n);
  protected readonly VEREDICTO = VEREDICTO;
  private todos = signal<Verificacion[]>([]);
  protected cargando = signal(true);
  protected error = signal('');

  /** Último veredicto de cada reto; los "distinto" de la v0.1 se muestran como pendientes. */
  protected ultimos = computed(() => {
    const m = new Map<string, Verificacion>();
    for (const v of this.todos()) m.set(v.reto, v);
    return [...m.values()].map(v =>
      v.veredicto === 'ENUNCIADO_DISTINTO' && !v.version ? { ...v, veredicto: 'PENDIENTE_REVERIFICAR' } : v,
    ).reverse();
  });

  constructor() {
    this.api.historial().then(h => this.todos.set(h)).catch(e => this.error.set((e as Error).message))
      .finally(() => this.cargando.set(false));
  }

  protected duracion(v: Verificacion) {
    const s = (new Date(v.fin).getTime() - new Date(v.inicio).getTime()) / 1000;
    if (!isFinite(s)) return '';
    return s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`;
  }
}
