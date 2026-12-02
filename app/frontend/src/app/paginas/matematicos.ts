import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Api, Prioridad, VEREDICTO } from '../api';
import { I18n } from '../i18n';
import { LatexPipe } from '../latex';

/** Página para matemáticos: qué pueden hacer aquí y por dónde empezar. */
@Component({
  selector: 'vm-matematicos',
  imports: [RouterLink, MatButtonModule, MatProgressBarModule, LatexPipe],
  template: `
    <h1>{{ i18n.t('h1Mate') }}</h1>
    <p class="lead">{{ i18n.t('mateLead') }}</p>

    <dl class="herramientas">
      <div><dt>{{ i18n.t('mateInvT') }}</dt><dd>{{ i18n.t('mateInvD') }}</dd></div>
      <div><dt>{{ i18n.t('mateRevT') }}</dt><dd>{{ i18n.t('mateRevD') }}</dd></div>
      <div><dt>{{ i18n.t('mateInfT') }}</dt><dd>{{ i18n.t('mateInfD') }}</dd></div>
    </dl>

    <section aria-labelledby="cola">
      <h2 id="cola">{{ i18n.t('colaT') }}</h2>
      <p class="vm-suave ancho">{{ i18n.t('colaP') }}</p>
      @if (error()) { <p class="aviso" role="alert">{{ error() }}</p> }
      @if (cargando()) { <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.t('cargando')" /> }
      @if (lista().length) {
        <div class="tabla vm-hoja">
          <table>
            <thead>
              <tr>
                <th scope="col">{{ i18n.t('colaReto') }}</th>
                <th scope="col">{{ i18n.t('colaFamilia') }}</th>
                <th scope="col">{{ i18n.t('colaMaquina') }}</th>
                <th scope="col" class="num">{{ i18n.t('colaDefs') }}</th>
                <th scope="col" class="num">{{ i18n.t('colaRevs') }}</th>
                <th scope="col"><span class="sr">{{ i18n.t('colaRevisar') }}</span></th>
              </tr>
            </thead>
            <tbody>
              @for (p of visibles(); track p.reto) {
                <tr>
                  <td class="mono">{{ p.reto }}</td>
                  <td><a [routerLink]="['/familia', +p.familia]">{{ p.familia }} · <span [innerHTML]="p.titulo | latex"></span></a></td>
                  <td><span class="veredicto" [attr.data-color]="VEREDICTO[p.maquina]?.color">{{ i18n.veredicto(p.maquina) }}</span></td>
                  <td class="num">{{ p.definiciones_propias }}</td>
                  <td class="num">{{ p.revisiones }}</td>
                  <td><a mat-stroked-button [routerLink]="['/revisar', p.reto]">{{ i18n.t('colaRevisar') }}</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (lista().length > mostrar()) {
          <button mat-button type="button" class="mas" (click)="mostrar.set(mostrar() + 25)">
            {{ i18n.t('colaMas', { n: min(25, lista().length - mostrar()) }) }}
          </button>
        }
      }
    </section>

    <section class="exportar">
      <a mat-flat-button [href]="api.exportarUrl()" download>{{ i18n.t('exportar') }}</a>
      <p class="vm-suave">{{ i18n.t('exportarP') }}</p>
    </section>
  `,
  styles: `
    .lead { font-family: var(--vm-serif); font-size: 1.15rem; line-height: 1.6; max-width: 68ch; }
    .herramientas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; margin: 28px 0 40px;
      border-top: 2px solid var(--vm-pizarra); padding-top: 18px; }
    .herramientas dt { font-weight: 600; margin-bottom: 6px; }
    .herramientas dd { margin: 0; color: var(--vm-suave); line-height: 1.55; }
    .ancho { max-width: 72ch; }
    .aviso { background: #fbe9e8; border-left: 4px solid var(--vm-rojo); padding: 10px 14px; }
    .tabla { overflow-x: auto; padding: 0; }
    table { width: 100%; border-collapse: collapse; font-size: 0.93rem; }
    th, td { text-align: left; padding: 10px 14px; border-bottom: 1px solid var(--vm-linea); vertical-align: middle; }
    th { font-weight: 600; font-size: 0.85rem; color: var(--vm-suave); }
    tr:last-child td { border-bottom: 0; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    td a:not([mat-stroked-button]) { text-decoration: none; }
    td a:not([mat-stroked-button]):hover { text-decoration: underline; }
    .veredicto { font-weight: 600; white-space: nowrap; }
    .veredicto[data-color='verde'] { color: var(--vm-verde); }
    .veredicto[data-color='rojo'] { color: var(--vm-rojo); }
    .veredicto[data-color='amarillo'] { color: var(--vm-ambar); }
    .veredicto:not([data-color]) { color: var(--vm-suave); font-weight: 400; }
    .mas { margin-top: 8px; }
    .exportar { margin-top: 40px; display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
    .exportar p { margin: 0; max-width: 60ch; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    @media (max-width: 820px) { .herramientas { grid-template-columns: 1fr; gap: 18px; } }
  `,
})
export class Matematicos {
  protected api = inject(Api);
  protected i18n = inject(I18n);
  protected readonly VEREDICTO = VEREDICTO;
  protected lista = signal<Prioridad[]>([]);
  protected mostrar = signal(25);
  protected visibles = computed(() => this.lista().slice(0, this.mostrar()));
  protected cargando = signal(true);
  protected error = signal('');
  protected min = Math.min;

  constructor() {
    this.api.prioridades().then(p => this.lista.set(p)).catch(e => this.error.set((e as Error).message))
      .finally(() => this.cargando.set(false));
  }
}
