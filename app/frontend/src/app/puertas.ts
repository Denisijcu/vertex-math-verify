import { Component, computed, inject, input } from '@angular/core';
import { I18n } from './i18n';
import { Progreso, Verificacion } from './api';

type EstadoPuerta = 'ok' | 'fallo' | 'activa' | 'espera';

interface Puerta { pregunta: string; detalle: string; estado: EstadoPuerta; }

/**
 * Las preguntas que se le hacen a cada resultado, como sellos en fila. Las tres primeras las
 * responde Lean; la cuarta, un segundo verificador independiente (nanoda). Los resultados de
 * antes de la v0.4 no tienen la cuarta: queda vacía ("sin revisar").
 */
export function puertasDe(v?: Verificacion | null, p?: Progreso | null): EstadoPuerta[] {
  if (p && p.paso !== 'terminado') {
    if (p.paso === 'compilando' || p.paso === 'preparando') return ['activa', 'espera', 'espera', 'espera'];
    if (p.paso === 'axiomas') return ['ok', 'activa', 'espera', 'espera'];
    if (p.paso === 'segundo') return ['ok', 'ok', 'ok', 'activa'];
    return ['ok', 'ok', 'activa', 'espera'];
  }
  if (!v) return ['espera', 'espera', 'espera', 'espera'];
  switch (v.veredicto) {
    case 'VERIFICADO': return ['ok', 'ok', 'ok', v.segundo_nucleo?.estado === 'ok' ? 'ok' : 'espera'];
    case 'RECHAZADO_SEGUNDO_NUCLEO': return ['ok', 'ok', 'ok', 'fallo'];
    case 'FALLO_BUILD': return ['fallo', 'espera', 'espera', 'espera'];
    case 'CON_SORRY':
    case 'AXIOMAS_EXTRA': return ['ok', 'fallo', 'espera', 'espera'];
    case 'ENUNCIADO_DISTINTO': return ['ok', 'ok', 'fallo', 'espera'];
    case 'VERIFICADO_SIN_ENUNCIADO':
    case 'PENDIENTE_REVERIFICAR': return ['ok', 'ok', 'espera', 'espera'];
    default: return ['espera', 'espera', 'espera', 'espera'];
  }
}

@Component({
  selector: 'vm-puertas',
  template: `
    <ol class="puertas" [class.compacta]="compacta()" [attr.aria-label]="i18n.t('pAria') + (titulo() ? ': ' + titulo() : '')">
      @for (p of puertas(); track p.pregunta; let i = $index) {
        <li class="puerta" [attr.data-estado]="p.estado">
          <span class="sello" aria-hidden="true">
            @switch (p.estado) {
              @case ('ok') { <span class="material-symbols-outlined">check</span> }
              @case ('fallo') { <span class="material-symbols-outlined">close</span> }
              @case ('activa') { <span class="material-symbols-outlined">more_horiz</span> }
              @default { {{ i + 1 }} }
            }
          </span>
          <span class="texto">
            <span class="pregunta">{{ p.pregunta }}</span>
            @if (!compacta()) { <span class="detalle">{{ p.detalle }}</span> }
            <span class="sr">{{ leyenda()[p.estado] }}</span>
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    .puertas { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); position: relative; }
    .puertas::before { content: ''; position: absolute; top: 22px; left: 12.5%; right: 12.5%; border-top: 2px dashed var(--vm-linea); }
    .puerta { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; padding: 0 6px; }
    .sello {
      width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center;
      background: var(--vm-hoja); border: 2px solid var(--vm-linea); color: var(--vm-suave);
      font: 600 16px var(--vm-sans); position: relative; z-index: 1;
    }
    .sello .material-symbols-outlined { font-size: 24px; vertical-align: 0; }
    [data-estado='ok'] .sello { background: var(--vm-verde); border-color: var(--vm-verde); color: #fff; }
    [data-estado='fallo'] .sello { background: #fff; border-color: var(--vm-rojo); color: var(--vm-rojo); border-width: 3px; }
    [data-estado='activa'] .sello { border-color: var(--vm-tinta); color: var(--vm-tinta); animation: latido 1.4s ease-in-out infinite; }
    .pregunta { font-weight: 600; font-size: 0.95rem; display: block; }
    .detalle { display: block; font-size: 0.85rem; color: var(--vm-suave); max-width: 22ch; margin: 2px auto 0; }
    [data-estado='fallo'] .pregunta { color: var(--vm-rojo); }
    .compacta .sello { width: 30px; height: 30px; font-size: 13px; }
    .compacta .sello .material-symbols-outlined { font-size: 18px; }
    .compacta::before { top: 15px; }
    .compacta .pregunta { font-size: 0.8rem; font-weight: 500; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    :host { display: block; container-type: inline-size; }
    /* Con explicaciones y poco ancho (la tarjeta de Inicio), cuatro columnas no caben: 2 x 2. */
    @container (max-width: 560px) {
      .puertas:not(.compacta) { grid-template-columns: repeat(2, 1fr); row-gap: 22px; }
      .puertas:not(.compacta)::before { display: none; }
    }
    @keyframes latido { 50% { box-shadow: 0 0 0 7px rgba(47, 91, 211, 0.15); } }
  `,
})
export class Puertas {
  verificacion = input<Verificacion | null>();
  progreso = input<Progreso | null>();
  compacta = input(false);
  titulo = input('');

  protected i18n = inject(I18n);
  protected leyenda = computed<Record<EstadoPuerta, string>>(() => ({
    ok: this.i18n.t('pOk'), fallo: this.i18n.t('pFallo'), activa: this.i18n.t('pActiva'), espera: this.i18n.t('pEspera'),
  }));

  protected puertas = computed<Puerta[]>(() => {
    const e = puertasDe(this.verificacion(), this.progreso());
    return [
      { pregunta: this.i18n.t('pCompila'), detalle: this.i18n.t('pCompilaD'), estado: e[0] },
      { pregunta: this.i18n.t('pTrampas'), detalle: this.i18n.t('pTrampasD'), estado: e[1] },
      { pregunta: this.i18n.t('pEnunciado'), detalle: this.i18n.t('pEnunciadoD'), estado: e[2] },
      { pregunta: this.i18n.t('pNucleo'), detalle: this.i18n.t('pNucleoD'), estado: e[3] },
    ];
  });
}
