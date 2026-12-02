import { Component, computed, inject, input } from '@angular/core';
import { Clave, I18n } from './i18n';
import { SEMAFORO, Semaforo } from './api';

@Component({
  selector: 'vm-semaforo',
  template: `<span class="chip" [attr.data-color]="color()" [title]="i18n.t(info().ayuda)">
    <span class="punto" aria-hidden="true"></span>{{ i18n.t(info().texto) }}</span>`,
  styles: `
    .chip { display: inline-flex; align-items: center; gap: 6px; font-size: 0.82rem; font-weight: 500;
      padding: 2px 10px 2px 8px; border-radius: 999px; background: #f2f5f8; color: var(--vm-pizarra); white-space: nowrap; }
    .punto { width: 9px; height: 9px; border-radius: 50%; background: var(--vm-gris); }
    [data-color='verde'] .punto { background: var(--vm-verde); }
    [data-color='parcial'] .punto { background: linear-gradient(90deg, var(--vm-verde) 50%, #c9d3dc 50%); }
    [data-color='amarillo'] .punto { background: var(--vm-ambar); }
    [data-color='rojo'] .punto { background: var(--vm-rojo); }
    [data-color='sin_verificar'] .punto { background: transparent; border: 2px solid var(--vm-tinta); width: 7px; height: 7px; }
    [data-color='verde'] { background: #e3f3eb; }
    [data-color='rojo'] { background: #fbe9e8; }
    [data-color='amarillo'] { background: #fbf1df; }
  `,
})
export class SemaforoChip {
  color = input.required<Semaforo>();
  protected i18n = inject(I18n);
  protected info = computed(() => SEMAFORO[this.color()] as { texto: Clave; ayuda: Clave });
}
