import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { Api, Resumen, Verificacion } from '../api';
import { I18n } from '../i18n';
import { Puertas } from '../puertas';

@Component({
  selector: 'vm-inicio',
  imports: [RouterLink, MatButtonModule, Puertas, DatePipe],
  template: `
    <section class="portada">
      <div class="texto">
        <h1>{{ i18n.t('h1Inicio') }}</h1>
        <p class="entrada">{{ i18n.t('entrada1') }} <em>{{ i18n.t('entradaEm') }}</em>{{ i18n.t('entrada2') }}</p>
        <div class="acciones">
          <a mat-flat-button routerLink="/explorar">{{ i18n.t('btnExplorar') }}</a>
          <a mat-stroked-button routerLink="/agente">{{ i18n.t('btnAgente') }}</a>
        </div>
      </div>

      <figure class="ejemplo vm-hoja">
        <figcaption>
          <span class="vm-suave">{{ i18n.t('revisadoPC') }}</span>
          <a routerLink="/familia/3" class="titulo-ej">{{ i18n.t('ejemploTitulo') }}</a>
        </figcaption>
        <vm-puertas [verificacion]="ejemplo()" [titulo]="i18n.t('ejemploTitulo')" />
        <p class="vm-suave leyenda">{{ i18n.t('leyendaSellos') }}</p>
        <p class="en-cristiano">{{ i18n.t('ejemploTexto') }}</p>
        @if (ejemplo(); as e) {
          <p class="vm-suave fecha">{{ i18n.t('ultimaRevision') }} {{ e.fin | date: 'd MMM y, h:mm a' : undefined : i18n.idioma() }}</p>
        }
      </figure>
    </section>

    @if (error()) {
      <p class="aviso" role="alert">{{ error() }}</p>
    }

    @if (resumen(); as r) {
      <section class="cifras" [attr.aria-label]="i18n.t('cifrasAria')">
        <div><strong>{{ r.manuscritos_pdf }}</strong><span>{{ i18n.t('cifManuscritos') }}</span></div>
        <div><strong>{{ r.familias_con_formalizacion_lean }}</strong><span>{{ i18n.t('cifLean', { n: r.familias }) }}</span></div>
        <div><strong>{{ r.retos_lean_totales }}</strong><span>{{ i18n.t('cifRetos') }}</span></div>
        <div class="nuestra"><strong>{{ verificados() }}</strong><span>{{ i18n.t('cifAqui') }}</span></div>
      </section>
    }

    <section class="bloque dos">
      <div>
        <h2>{{ i18n.t('quePaso') }}</h2>
        <ol class="linea">
          <li><span class="cuando">{{ i18n.t('l1c') }}</span>{{ i18n.t('l1t') }}</li>
          <li><span class="cuando">{{ i18n.t('l2c') }}</span>{{ i18n.t('l2t') }}</li>
          <li><span class="cuando">{{ i18n.t('l3c') }}</span>{{ i18n.t('l3a') }} <code>unchecked</code>{{ i18n.t('l3b') }}</li>
          <li><span class="cuando">{{ i18n.t('l4c') }}</span>{{ i18n.t('l4t') }}</li>
        </ol>
      </div>
      <div>
        <h2>{{ i18n.t('porQue') }}</h2>
        <p>{{ i18n.t('pq1a') }} <strong>{{ i18n.t('pq1b') }}</strong>.</p>
        <p>{{ i18n.t('pq2') }}</p>
        <p class="vm-suave">{{ i18n.t('pq3a') }} <em>{{ i18n.t('pq3b') }}</em> {{ i18n.t('pq3c') }}</p>
        <p class="frase">{{ i18n.t('frase') }}</p>
      </div>
    </section>

    @if (resumen(); as r) {
      <section class="bloque">
        <h2>{{ i18n.t('donde') }}</h2>
        <p>{{ i18n.t('dondeP') }}</p>
        <ul class="areas">
          @for (a of r.areas; track a.area) {
            <li>
              <a [routerLink]="['/explorar']" [queryParams]="{ area: a.area }" class="nombre-area">{{ a.area }}</a>
              <span class="barra" [attr.aria-label]="i18n.t('deConLean', { a: a.con_lean, b: a.familias })">
                <span class="total" [style.width.%]="(a.familias / maxArea()) * 100">
                  <span class="lean" [style.width.%]="(a.con_lean / a.familias) * 100"></span>
                </span>
              </span>
              <span class="num">{{ a.con_lean }}/{{ a.familias }}</span>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    .portada { display: grid; grid-template-columns: 1.15fr 1fr; gap: clamp(24px, 4vw, 56px); align-items: center; padding: 8px 0 32px; }
    .entrada { font-size: 1.15rem; color: var(--vm-pizarra); }
    .acciones { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px; }
    .ejemplo { margin: 0; padding: 22px 22px 14px; box-shadow: 0 1px 0 var(--vm-linea), 0 12px 32px -18px rgba(31, 59, 77, 0.35); }
    figcaption { display: flex; flex-direction: column; margin-bottom: 18px; }
    figcaption .vm-suave { font-size: 0.85rem; }
    .titulo-ej { font: 600 1.35rem var(--vm-serif); color: var(--vm-pizarra); text-decoration: none; }
    .titulo-ej:hover { color: var(--vm-tinta); }
    .en-cristiano { margin: 18px 0 6px; font-family: var(--vm-serif); font-size: 1.05rem; }
    .fecha { font-size: 0.82rem; margin: 0; }
    .frase { font: 600 1.15rem var(--vm-serif); color: var(--vm-pizarra); border-left: 3px solid var(--vm-verde); padding-left: 14px; }
    .aviso { background: #fbe9e8; border-left: 4px solid var(--vm-rojo); padding: 10px 14px; }
    .cifras { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border-top: 2px solid var(--vm-pizarra); border-bottom: 1px solid var(--vm-linea); margin-bottom: 40px; }
    .cifras div { padding: 16px 16px 14px 0; display: flex; flex-direction: column; }
    .cifras strong { font: 600 2rem var(--vm-serif); }
    .cifras span { font-size: 0.9rem; color: var(--vm-suave); }
    .cifras .nuestra strong { color: var(--vm-verde); }
    .bloque { margin-bottom: 44px; }
    .dos { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(24px, 4vw, 56px); }
    .linea { list-style: none; margin: 0; padding: 0 0 0 18px; border-left: 2px solid var(--vm-linea); }
    .linea li { position: relative; padding: 0 0 18px 4px; }
    .linea li::before { content: ''; position: absolute; left: -26px; top: 6px; width: 12px; height: 12px; border-radius: 50%; background: var(--vm-papel); border: 2px solid var(--vm-pizarra); }
    .linea li:last-child::before { background: var(--vm-verde); border-color: var(--vm-verde); }
    .cuando { display: block; font-weight: 600; font-size: 0.9rem; }
    .leyenda { font-size: 0.85rem; text-align: center; margin: 14px auto 0; }
    .areas { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
    .areas li { display: grid; grid-template-columns: minmax(150px, 260px) 1fr 52px; align-items: center; gap: 12px; }
    .nombre-area { color: var(--vm-pizarra); text-decoration: none; font-size: 0.93rem; }
    .nombre-area:hover { color: var(--vm-tinta); text-decoration: underline; }
    .barra { display: block; height: 14px; }
    .total { display: block; height: 100%; background: #cfdbe6; border-radius: 3px; overflow: hidden; }
    .lean { display: block; height: 100%; background: var(--vm-pizarra); }
    .num { font-size: 0.85rem; color: var(--vm-suave); text-align: right; font-variant-numeric: tabular-nums; }
    @media (max-width: 860px) {
      .portada, .dos { grid-template-columns: 1fr; }
      .cifras { grid-template-columns: repeat(2, 1fr); }
      .areas li { grid-template-columns: 1fr 52px; }
      .areas .barra { grid-column: 1 / -1; grid-row: 2; }
    }
  `,
})
export class Inicio {
  private api = inject(Api);
  protected i18n = inject(I18n);
  protected resumen = signal<Resumen | null>(null);
  protected ejemplo = signal<Verificacion | null>(null);
  protected error = signal('');

  protected verificados = computed(() => this.resumen()?.veredicto_actual_por_reto['VERIFICADO'] ?? 0);
  protected maxArea = computed(() => Math.max(1, ...(this.resumen()?.areas ?? []).map(a => a.familias)));

  constructor() {
    this.api.resumen().then(r => this.resumen.set(r)).catch(e => this.error.set(e.message));
    this.api.historial('QuasiRiemannHypothesis').then(h => this.ejemplo.set(h.at(-1) ?? null)).catch(() => {});
  }
}
