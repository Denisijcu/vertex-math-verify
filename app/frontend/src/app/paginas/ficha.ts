import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Api, Familia, Reto, Trabajo, VEREDICTO, Verificacion } from '../api';
import { Clave, I18n } from '../i18n';
import { Puertas } from '../puertas';
import { SemaforoChip } from '../semaforo';
import { LatexPipe } from '../latex';

interface EstadoReto {
  ultima: Verificacion | null;
  trabajo: Trabajo | null;
  enunciado: string | null;
  verEnunciado: boolean;
}

@Component({
  selector: 'vm-ficha',
  imports: [RouterLink, DatePipe, MatButtonModule, MatProgressBarModule, Puertas, SemaforoChip, LatexPipe],
  template: `
    <a routerLink="/explorar" class="volver"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span> {{ i18n.t('volverExplorar') }}</a>

    @if (error()) { <p class="aviso" role="alert">{{ error() }}</p> }
    @if (!familia() && !error()) { <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.t('cargando')" /> }

    @if (familia(); as f) {
      <header class="cabeza">
        <span class="num">{{ i18n.t('familiaW') }} {{ f.familia }} · {{ f.area }}</span>
        <h1 [innerHTML]="f.titulo | latex"></h1>
        <vm-semaforo [color]="f.semaforo" />
        @if (f.retos_vmf?.length) {
          <span class="chip-vmf">{{ i18n.t('vmfChip', { a: vmfVerificados(f), b: f.retos_vmf!.length }) }}</span>
        }
      </header>

      <section class="dos">
        <div>
          <h2>{{ i18n.t('queAfirma') }}</h2>
          <p class="original" lang="en" [innerHTML]="f.resumen | latex"></p>
          <p class="vm-suave nota">{{ i18n.t('textoOriginal') }}</p>
          <a mat-flat-button [routerLink]="['/agente']" [queryParams]="{ pregunta: preguntaEspanol() }">
            <span class="material-symbols-outlined" aria-hidden="true">translate</span> {{ i18n.t('explicame') }}
          </a>
        </div>
        <aside>
          <h2>{{ i18n.t('manuscritos') }}</h2>
          <ul class="pdfs">
            @for (m of f.manuscritos; track m.pdf) {
              <li><a [href]="api.pdfUrl(m.pdf)" target="_blank" rel="noopener">
                <span class="material-symbols-outlined" aria-hidden="true">picture_as_pdf</span><span [innerHTML]="m.titulo | latex"></span></a></li>
            }
          </ul>
        </aside>
      </section>

      <section>
        <h2>{{ i18n.t('retosLean') }}</h2>
        @if (!f.retos.length && !f.retos_vmf?.length) {
          <div class="vm-hoja vacio">
            <p>{{ i18n.t('sinLeanFicha') }}</p>
          </div>
        } @else if (!f.retos.length) {
          <p class="aviso info">{{ i18n.t('vmfNota') }}</p>
          @if (ocupado()) { <p class="aviso ambar" role="status">{{ ocupado() }}</p> }
        } @else {
          <p class="vm-suave">{{ i18n.t('retosP') }}</p>
          @if (ocupado()) { <p class="aviso ambar" role="status">{{ ocupado() }}</p> }
        }
        <div class="retos">
          @for (r of f.detalle_retos; track r.reto) {
            @let st = estados()[r.reto];
            <article class="reto vm-hoja">
              <header>
                <h3 class="mono">{{ r.reto }}</h3>
                @if (r.origen && r.origen !== 'openai') { <span class="origen">{{ i18n.t('vmfEtiqueta') }}</span> }
                @if (st?.ultima; as u) {
                  <span class="veredicto" [attr.data-color]="VEREDICTO[u.veredicto]?.color">{{ i18n.veredicto(u.veredicto) }}</span>
                }
              </header>

              <vm-puertas [verificacion]="st?.ultima ?? null" [progreso]="st?.trabajo?.progreso ?? null" [titulo]="r.reto" [compacta]="true" />

              @if (st?.trabajo?.estado === 'corriendo') {
                @let p = st!.trabajo!.progreso;
                <div class="vivo" role="status" aria-live="polite">
                  <span>{{ textoPaso(p?.paso) }}
                    @if (p && p.paso === 'compilando' && p.total) { — {{ i18n.t('piezas', { a: num(p.actual), b: num(p.total) }) }} }</span>
                  <mat-progress-bar [mode]="p && p.total && p.paso === 'compilando' ? 'determinate' : 'indeterminate'"
                    [value]="p && p.total ? (p.actual / p.total) * 100 : 0" />
                  @if (p?.fallos_memoria) { <span class="vm-suave">{{ i18n.t('sinMemoria', { n: p!.fallos_memoria ?? 0 }) }}</span> }
                </div>
              } @else if (st?.ultima; as u) {
                <dl class="datos">
                  <dt>{{ i18n.t('teoremas') }}</dt><dd class="mono">{{ r.teoremas.join(', ') }}</dd>
                  <dt>{{ i18n.t('axiomasUsa') }}</dt><dd>{{ axiomas(u) }}</dd>
                  @if (u.diferencias?.length) { <dt>{{ i18n.t('diferencias') }}</dt><dd class="rojo">{{ u.diferencias!.join('; ') }}</dd> }
                  <dt>{{ i18n.t('segundoNucleo') }}</dt><dd>{{ textoNucleo(u) }}</dd>
                  <dt>{{ i18n.t('revisado') }}</dt><dd>{{ u.fin | date: 'd MMM y, h:mm a' : undefined : i18n.idioma() }}</dd>
                </dl>
              } @else {
                <p class="vm-suave">{{ i18n.t('noVerificado') }}</p>
              }

              <div class="botones">
                <button mat-stroked-button type="button" (click)="alternarEnunciado(r)">
                  {{ i18n.t(st?.verEnunciado ? 'ocultarEnunciado' : 'verEnunciado') }}
                </button>
                <button mat-flat-button type="button" (click)="verificar(r.reto)"
                  [disabled]="!!ocupado() || st?.trabajo?.estado === 'corriendo'">
                  {{ i18n.t(st?.ultima ? 'verificarOtra' : 'verificar') }}
                </button>
                <a mat-stroked-button [routerLink]="['/revisar', r.reto]">{{ i18n.t('revisarEnunciado') }}</a>
                <a mat-button [href]="api.informeUrl(r.reto)" download>
                  <span class="material-symbols-outlined" aria-hidden="true">download</span>{{ i18n.t('informe') }}</a>
              </div>
              @if (f.revisiones?.[r.reto]; as rv) {
                <p class="humana">
                  <span class="material-symbols-outlined" aria-hidden="true">rate_review</span>
                  <span class="et">{{ i18n.t('revHumanas') }}:</span>
                  @if (rv.total) {
                    {{ i18n.t('revConteo', { f: rv.conteo.FIEL, d: rv.conteo.MAS_DEBIL, u: rv.conteo.DUDOSO }) }}
                  } @else {
                    <span class="vm-suave">{{ i18n.t('revNinguna') }}</span>
                  }
                </p>
              }
              @if (st?.verEnunciado) {
                <pre class="lean" tabindex="0">{{ st?.enunciado ?? i18n.t('cargandoT') }}</pre>
              }
            </article>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .volver { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; margin-bottom: 16px; }
    .humana { display: flex; align-items: center; gap: 6px; font-size: 0.88rem; margin: 10px 0 0; flex-wrap: wrap; }
    .humana .material-symbols-outlined { font-size: 18px; color: var(--vm-tinta); }
    .humana .et { font-weight: 600; }
    a[mat-button] .material-symbols-outlined { font-size: 18px; margin-right: 4px; }
    .aviso { background: #fbe9e8; border-left: 4px solid var(--vm-rojo); padding: 10px 14px; }
    .aviso.ambar { background: #fbf1df; border-color: var(--vm-ambar); }
    .aviso.info { background: #e8f0f8; border-color: #3b6ea5; }
    .cabeza { margin-bottom: 28px; }
    .cabeza .num { color: var(--vm-suave); font-size: 0.95rem; }
    .cabeza h1 { margin: 4px 0 10px; }
    .dos { display: grid; grid-template-columns: 1.4fr 1fr; gap: clamp(24px, 4vw, 48px); margin-bottom: 40px; }
    .original { font-family: var(--vm-serif); font-size: 1.08rem; line-height: 1.65; }
    .nota { font-size: 0.85rem; }
    .pdfs { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
    .pdfs a { display: flex; gap: 8px; align-items: flex-start; text-decoration: none; }
    .pdfs a:hover { text-decoration: underline; }
    .vacio { padding: 18px 20px; }
    .retos { display: grid; gap: 16px; }
    .reto { padding: 18px 20px; display: grid; gap: 16px; }
    .reto header { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    .reto h3 { font-family: var(--vm-mono); font-size: 1.05rem; margin: 0; }
    .veredicto { font-weight: 600; font-size: 0.9rem; }
    .chip-vmf { display: inline-flex; margin-left: 8px; font-size: 0.82rem; padding: 2px 10px; border-radius: 999px; border: 1px solid #3b6ea5; color: #2c5684; background: #e8f0f8; }
    .origen { margin-left: 12px; margin-right: auto; font-size: 0.78rem; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--vm-suave); color: var(--vm-suave); }
    .veredicto[data-color='verde'] { color: var(--vm-verde); }
    .veredicto[data-color='rojo'] { color: var(--vm-rojo); }
    .veredicto[data-color='amarillo'] { color: var(--vm-ambar); }
    .vivo { display: grid; gap: 8px; font-size: 0.92rem; }
    .datos { display: grid; grid-template-columns: max-content 1fr; gap: 4px 16px; margin: 0; font-size: 0.92rem; }
    .datos dt { color: var(--vm-suave); }
    .datos dd { margin: 0; overflow-wrap: anywhere; }
    .rojo { color: var(--vm-rojo); }
    .botones { display: flex; gap: 10px; flex-wrap: wrap; }
    .lean { margin: 0; padding: 16px; background: #f5f8fb; border: 1px solid var(--vm-linea); border-radius: 6px;
      font-size: 0.85rem; line-height: 1.5; overflow-x: auto; white-space: pre; }
    @media (max-width: 860px) { .dos { grid-template-columns: 1fr; } .datos { grid-template-columns: 1fr; } }
  `,
})
export class Ficha {
  protected api = inject(Api);
  protected i18n = inject(I18n);
  numero = input.required<string>();

  protected readonly VEREDICTO = VEREDICTO;
  /** Retos de vertex-math-formalize de esta familia cuya última verificación es VERIFICADO. */
  protected vmfVerificados(f: Familia): number {
    return (f.retos_vmf ?? []).filter(r => this.estados()[r]?.ultima?.veredicto === 'VERIFICADO').length;
  }
  protected familia = signal<Familia | null>(null);
  protected estados = signal<Record<string, EstadoReto>>({});
  protected ocupado = signal<string | null>(null);
  protected error = signal('');
  private sondeo?: ReturnType<typeof setInterval>;
  private habiaTrabajo = false;

  protected preguntaEspanol = computed(() => {
    const f = this.familia();
    if (!f) return '';
    const reto = f.retos[0] ? this.i18n.t('preguntaReto', { r: f.retos[0] }) : '';
    return this.i18n.t('preguntaFamilia', { n: +f.familia, t: f.titulo, r: reto });
  });

  constructor() {
    effect(() => { this.cargar(+this.numero()); });
    inject(DestroyRef).onDestroy(() => clearInterval(this.sondeo));
  }

  private async cargar(n: number) {
    this.error.set('');
    this.familia.set(null);
    try {
      const f = await this.api.familia(n);
      const historial = await this.api.historial();
      const est: Record<string, EstadoReto> = {};
      // También los retos de vertex-math-formalize: sin esto su tarjeta no mostraría el resultado.
      for (const r of [...f.retos, ...(f.retos_vmf ?? [])]) {
        const propias = historial.filter(h => h.reto === r);
        est[r] = { ultima: propias.at(-1) ?? null, trabajo: null, enunciado: null, verEnunciado: false };
      }
      this.estados.set(est);
      this.familia.set(f);
      await this.revisarTrabajos();
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }

  /** Busca trabajos en curso (de esta u otra pestaña) y arranca el sondeo si hace falta. */
  private async revisarTrabajos() {
    const v = await this.api.verificaciones();
    this.ocupado.set(v.ocupado);
    const est = { ...this.estados() };
    let alguno = false;
    for (const t of v.trabajos) {
      if (est[t.reto]) {
        est[t.reto] = { ...est[t.reto], trabajo: t };
        if (t.estado === 'corriendo') alguno = true;
        else if (t.resultado) est[t.reto].ultima = t.resultado;
      }
    }
    this.estados.set(est);
    // Al terminar una verificación, pedir otra vez la familia: su color depende del resultado.
    if (this.habiaTrabajo && !alguno) {
      try { this.familia.set(await this.api.familia(+this.numero())); } catch { /* se queda el anterior */ }
    }
    this.habiaTrabajo = alguno;
    clearInterval(this.sondeo);
    if (alguno) this.sondeo = setInterval(() => this.revisarTrabajos(), 3000);
  }

  async verificar(reto: string) {
    try {
      await this.api.verificar(reto);
      await this.revisarTrabajos();
    } catch (e) {
      this.ocupado.set((e as Error).message);
    }
  }

  async alternarEnunciado(r: Reto) {
    const est = { ...this.estados() };
    const st = { ...est[r.reto], verEnunciado: !est[r.reto].verEnunciado };
    est[r.reto] = st;
    this.estados.set(est);
    if (st.verEnunciado && !st.enunciado) {
      try {
        const e = await this.api.enunciado(r.reto);
        this.estados.update(x => ({ ...x, [r.reto]: { ...x[r.reto], enunciado: e.enunciado ?? '' } }));
      } catch (err) {
        this.estados.update(x => ({ ...x, [r.reto]: { ...x[r.reto], enunciado: (err as Error).message } }));
      }
    }
  }

  protected axiomas(u: Verificacion) {
    const todos = [...new Set(Object.values(u.axiomas ?? {}).flat())];
    const estandar = ['propext', 'Classical.choice', 'Quot.sound'];
    if (!todos.length) return '—';
    return todos.join(', ') + (todos.every(a => estandar.includes(a)) ? this.i18n.t('soloEstandar') : '');
  }

  protected num(n: number) { return n.toLocaleString(this.i18n.idioma()); }

  /** Lo que dijo el segundo verificador (nanoda). Los resultados de antes de la v0.4 no lo tienen. */
  protected textoNucleo(u: Verificacion) {
    const s = u.segundo_nucleo;
    if (!s) return this.i18n.t('segundoNo');
    switch (s.estado) {
      case 'ok': return this.i18n.t('segundoOk', { n: this.num(s.declaraciones ?? 0) });
      case 'rechaza': return this.i18n.t('segundoRechaza', { d: s.detalle ?? '' });
      case 'no_disponible': return this.i18n.t('segundoNoDisp', { d: s.detalle ?? '' });
      default: return this.i18n.t('segundoError', { d: s.detalle ?? '' });
    }
  }

  protected textoPaso(p?: string) {
    const k = ({ preparando: 'pasoPreparando', compilando: 'pasoCompilando', axiomas: 'pasoAxiomas',
      enunciado: 'pasoEnunciado', segundo: 'pasoSegundo', terminado: 'pasoTerminado' } as Record<string, Clave>)[p ?? ''] ?? 'pasoTrabajando';
    return this.i18n.t(k);
  }
}
