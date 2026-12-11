import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import {
  Api, Inventario, Respuesta, Revision, VEREDICTO, VEREDICTO_HUMANO, Verificacion, VeredictoHumano,
} from '../api';
import { Clave, I18n } from '../i18n';
import { Puertas } from '../puertas';
import { LatexPipe } from '../latex';

type Pregunta = 'hipotesis' | 'definiciones' | 'fuerza' | 'cuantificadores';

/**
 * Revisión humana de un enunciado: lo que promete el artículo frente a lo que dice Lean.
 * Es la parte que ninguna máquina puede decidir.
 */
@Component({
  selector: 'vm-revisar',
  imports: [RouterLink, DatePipe, FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, Puertas, LatexPipe],
  template: `
    @if (inv(); as v) {
      @if (v.familia; as f) {
        <a class="volver" [routerLink]="['/familia', +f.familia]">
          <span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>{{ i18n.t('volverFicha', { n: f.familia }) }}</a>
      }
      <h1>{{ i18n.t('h1Revisar', { r: reto() }) }}</h1>
      <p class="lead">{{ i18n.t('revisarP') }}</p>
      @if (v.origen && v.origen !== 'openai') { <p class="vmf" role="note">{{ i18n.t('vmfRevisar') }}</p> }

      <div class="lados">
        <section class="lado" aria-labelledby="articulo">
          <h2 id="articulo">{{ i18n.t('ladoArticulo') }}</h2>
          @if (v.familia; as f) {
            <p class="etq">{{ i18n.t('resumenOpenai') }} · {{ f.familia }}, <span [innerHTML]="f.titulo | latex"></span></p>
            <p class="serif" lang="en" [innerHTML]="f.resumen | latex"></p>
            @if (v.alcance_openai) {
              <p class="etq">{{ i18n.t('alcanceOpenai') }}</p>
              <p class="serif alcance" lang="en" [innerHTML]="v.alcance_openai | latex"></p>
            }
            <p class="etq">{{ i18n.t('manuscritos') }}</p>
            <ul class="pdfs">
              @for (m of f.manuscritos; track m.pdf) {
                <li><a [href]="api.pdfUrl(m.pdf)" target="_blank" rel="noopener">
                  <span class="material-symbols-outlined" aria-hidden="true">picture_as_pdf</span><span [innerHTML]="m.titulo | latex"></span></a></li>
              }
            </ul>
            <p class="vm-suave nota">{{ i18n.t('textoOriginal') }}</p>
          }
        </section>

        <section class="lado" aria-labelledby="lean">
          <h2 id="lean">{{ i18n.t('ladoLean') }}</h2>
          <p class="etq">{{ i18n.t(v.principales.length > 1 ? 'teoremasPrincipales' : 'teoremaPrincipal') }}</p>
          @for (d of v.principales; track d.nombre) {
            <pre class="lean" tabindex="0">{{ d.fuente }}</pre>
          }
          @if (claves().length) {
            <p class="etq">{{ i18n.t('defsTeorema') }}</p>
            @for (d of claves(); track $index) {
              <pre class="lean" tabindex="0">{{ d.fuente }}</pre>
            }
          }
          @if (v.axiomas_declarados.length) {
            <p class="aviso" role="note">{{ i18n.t('axiomasDeclarados', { a: v.axiomas_declarados.join(', ') }) }}</p>
          }
        </section>
      </div>

      <section class="bloque" aria-labelledby="propias">
        <h2 id="propias">{{ i18n.t('propiasT', { n: v.propias.length }) }}</h2>
        @if (v.propias.length) {
          <p class="vm-suave ancho">{{ i18n.t(v.origen && v.origen !== 'openai' ? 'propiasPvmf' : 'propiasP') }}</p>
          <div class="decls">
            @for (d of v.propias; track $index) {
              <details class="decl vm-hoja">
                <summary>
                  <span class="tipo" [attr.data-tipo]="d.tipo">{{ d.palabra }}</span>
                  <span class="mono">{{ d.nombre || d.palabra }}</span>
                  @if (d.en_teorema) { <span class="marca">{{ i18n.t('enTeorema') }}</span> }
                </summary>
                <pre class="lean" tabindex="0">{{ d.fuente }}</pre>
              </details>
            }
          </div>
        } @else {
          <p class="vm-suave">{{ i18n.t('propiasNinguna') }}</p>
        }
      </section>

      @if (v.externos.length) {
        <section class="bloque" aria-labelledby="externos">
          <h2 id="externos">{{ i18n.t('externosT') }}</h2>
          <p class="vm-suave ancho">{{ i18n.t('externosP') }}</p>
          <ul class="chips">
            @for (e of v.externos; track e.nombre) {
              <li><a class="mono" [href]="e.docs" target="_blank" rel="noopener">{{ e.nombre }}</a></li>
            }
          </ul>
        </section>
      }

      <section class="bloque" aria-labelledby="maquinas">
        <h2 id="maquinas">{{ i18n.t('maquinasT') }}</h2>
        @if (ultima(); as u) {
          <p><span class="veredicto" [attr.data-color]="VEREDICTO[u.veredicto]?.color">{{ i18n.veredicto(u.veredicto) }}</span>
            <span class="vm-suave"> · {{ u.fin | date: 'd MMM y' : undefined : i18n.idioma() }}</span></p>
          <vm-puertas [verificacion]="u" [compacta]="true" [titulo]="reto()" />
        } @else {
          <p class="vm-suave">{{ i18n.t('maquinasNo') }}</p>
        }
        <p><a mat-stroked-button [href]="api.informeUrl(reto())" download>
          <span class="material-symbols-outlined" aria-hidden="true">download</span>{{ i18n.t('descargarInforme') }}</a></p>
      </section>

      <section class="bloque" aria-labelledby="form">
        <h2 id="form">{{ i18n.t('formT') }}</h2>
        <form class="vm-hoja formulario" (ngSubmit)="guardar()">
          @for (p of preguntas; track p.id) {
            <fieldset class="pregunta">
              <legend>{{ i18n.t(p.texto) }}</legend>
              <div class="opciones">
                @for (r of respuestas; track r.id) {
                  <label><input type="radio" [attr.name]="p.id" [value]="r.id" [checked]="lista()[p.id] === r.id"
                    (change)="responder(p.id, r.id)" /> {{ i18n.t(r.texto) }}</label>
                }
              </div>
            </fieldset>
          }

          <fieldset class="pregunta">
            <legend>{{ i18n.t('veredictoT') }}</legend>
            <div class="veredictos">
              @for (h of humanos; track h) {
                <label class="opcion-v" [attr.data-color]="VEREDICTO_HUMANO[h]" [class.elegida]="veredicto() === h">
                  <input type="radio" name="veredicto" [value]="h" [checked]="veredicto() === h" (change)="veredicto.set(h)" />
                  <span class="titulo">{{ i18n.t($any('h' + h)) }}</span>
                  <span class="vm-suave">{{ i18n.t($any('h' + h + 'D')) }}</span>
                </label>
              }
            </div>
          </fieldset>

          <div class="campos">
            <mat-form-field appearance="outline">
              <mat-label>{{ i18n.t('revisor') }}</mat-label>
              <input matInput name="revisor" [ngModel]="revisor()" (ngModelChange)="revisor.set($event)" maxlength="80" autocomplete="name" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ i18n.t('afiliacion') }}</mat-label>
              <input matInput name="afiliacion" [ngModel]="afiliacion()" (ngModelChange)="afiliacion.set($event)" maxlength="120" autocomplete="organization" />
            </mat-form-field>
          </div>
          <mat-form-field appearance="outline" class="ancho-total">
            <mat-label>{{ i18n.t('comentario') }}</mat-label>
            <textarea matInput name="comentario" rows="5" [ngModel]="comentario()" (ngModelChange)="comentario.set($event)" maxlength="4000"></textarea>
            <mat-hint>{{ i18n.t('comentarioAyuda') }}</mat-hint>
          </mat-form-field>

          @if (aviso()) { <p class="aviso" role="alert">{{ aviso() }}</p> }
          @if (guardada()) { <p class="ok" role="status">{{ i18n.t('revGuardada') }}</p> }
          <div class="enviar">
            <button mat-flat-button type="submit" [disabled]="guardando()">
              {{ i18n.t(guardando() ? 'guardandoRev' : 'guardarRev') }}</button>
            <span class="vm-suave">{{ i18n.t('privacidad') }}</span>
          </div>
        </form>
      </section>

      @if (revs().length) {
        <section class="bloque" aria-labelledby="anteriores">
          <h2 id="anteriores">{{ i18n.t('revAnteriores') }}</h2>
          <ul class="revs">
            @for (r of revs(); track r.id) {
              <li class="vm-hoja">
                <span class="veredicto" [attr.data-color]="VEREDICTO_HUMANO[r.veredicto]">{{ i18n.t($any('h' + r.veredicto)) }}</span>
                <span> · {{ r.revisor }}@if (r.afiliacion) { ({{ r.afiliacion }}) }</span>
                <span class="vm-suave"> · {{ r.fecha | date: 'd MMM y' : undefined : i18n.idioma() }}</span>
                @if (r.comentario) { <p class="comentario">{{ r.comentario }}</p> }
              </li>
            }
          </ul>
        </section>
      }
    } @else if (error()) {
      <p class="aviso" role="alert">{{ error() }}</p>
    } @else {
      <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.t('cargando')" />
    }
  `,
  styles: `
    .volver { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; margin-bottom: 16px; }
    .lead { font-family: var(--vm-serif); font-size: 1.1rem; line-height: 1.6; max-width: 68ch; }
    .lados { display: grid; grid-template-columns: 1fr 1fr; gap: 0; margin: 28px 0 8px; border-top: 2px solid var(--vm-pizarra); }
    .lado { padding: 16px 24px 8px 0; min-width: 0; }
    .lado + .lado { padding: 16px 0 8px 24px; border-left: 1px solid var(--vm-linea); }
    .lado h2 { margin-top: 0; }
    .etq { font-size: 0.82rem; font-weight: 600; color: var(--vm-suave); margin: 18px 0 4px; }
    .serif { font-family: var(--vm-serif); font-size: 1.02rem; line-height: 1.65; margin: 0; }
    .alcance { white-space: pre-line; }
    .vmf { background: #e8f0f8; border-left: 4px solid #3b6ea5; padding: 10px 14px; }
    .pdfs { list-style: none; padding: 0; margin: 4px 0; }
    .pdfs a { display: inline-flex; gap: 6px; align-items: center; text-decoration: none; padding: 3px 0; }
    .nota { font-size: 0.82rem; }
    .lean { background: #f6f8fa; border: 1px solid var(--vm-linea); border-radius: 6px; padding: 12px 14px; overflow-x: auto;
      font-size: 0.84rem; line-height: 1.5; margin: 6px 0 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
    .bloque { margin-top: 40px; }
    .ancho { max-width: 72ch; }
    .decls { display: grid; gap: 6px; }
    .decl { padding: 0; }
    .decl summary { cursor: pointer; padding: 10px 14px; display: flex; gap: 10px; align-items: baseline; list-style-position: inside; }
    .decl summary .mono { font-size: 0.88rem; word-break: break-all; }
    .decl .lean { margin: 0 14px 14px; }
    .tipo { font-size: 0.75rem; font-weight: 600; color: var(--vm-tinta); min-width: 74px; }
    .tipo[data-tipo='axioma'] { color: var(--vm-rojo); }
    .marca { margin-left: auto; font-size: 0.75rem; font-weight: 600; color: var(--vm-pizarra); background: #e8eef9;
      border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
    vm-puertas { display: block; margin: 12px 0 20px; }
    .chips { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 6px; }
    .chips a { display: inline-block; padding: 4px 10px; border: 1px solid var(--vm-linea); border-radius: 999px; background: var(--vm-hoja);
      font-size: 0.82rem; text-decoration: none; }
    .chips a:hover { border-color: var(--vm-tinta); }
    .veredicto { font-weight: 600; }
    .veredicto[data-color='verde'] { color: var(--vm-verde); }
    .veredicto[data-color='rojo'] { color: var(--vm-rojo); }
    .veredicto[data-color='amarillo'] { color: var(--vm-ambar); }
    a[mat-stroked-button] .material-symbols-outlined { margin-right: 6px; font-size: 20px; }
    .formulario { padding: 20px 24px; display: grid; gap: 18px; }
    .pregunta { border: 0; padding: 0; margin: 0; }
    .pregunta legend { font-weight: 500; margin-bottom: 8px; padding: 0; }
    .opciones { display: flex; gap: 22px; flex-wrap: wrap; }
    .opciones label { display: inline-flex; gap: 6px; align-items: center; cursor: pointer; }
    .veredictos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .opcion-v { display: grid; gap: 2px; border: 1px solid var(--vm-linea); border-radius: 8px; padding: 12px 14px; cursor: pointer; position: relative; }
    .opcion-v input { position: absolute; opacity: 0; }
    .opcion-v .titulo { font-weight: 600; }
    .opcion-v:focus-within { outline: 2px solid var(--vm-tinta); outline-offset: 2px; }
    .opcion-v.elegida[data-color='verde'] { border-color: var(--vm-verde); box-shadow: inset 4px 0 0 var(--vm-verde); }
    .opcion-v.elegida[data-color='rojo'] { border-color: var(--vm-rojo); box-shadow: inset 4px 0 0 var(--vm-rojo); }
    .opcion-v.elegida[data-color='amarillo'] { border-color: var(--vm-ambar); box-shadow: inset 4px 0 0 var(--vm-ambar); }
    .campos { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
    .ancho-total { width: 100%; }
    .enviar { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
    .aviso { background: #fbe9e8; border-left: 4px solid var(--vm-rojo); padding: 10px 14px; margin: 0; }
    .ok { background: #e6f4ec; border-left: 4px solid var(--vm-verde); padding: 10px 14px; margin: 0; }
    .revs { list-style: none; padding: 0; display: grid; gap: 8px; }
    .revs li { padding: 12px 16px; }
    .comentario { margin: 6px 0 0; white-space: pre-line; }
    @media (max-width: 860px) {
      .lados { grid-template-columns: 1fr; }
      .lado, .lado + .lado { padding: 16px 0 8px; border-left: 0; }
      .lado + .lado { border-top: 1px solid var(--vm-linea); }
      .veredictos, .campos { grid-template-columns: 1fr; }
    }
  `,
})
export class Revisar {
  reto = input.required<string>();

  protected api = inject(Api);
  protected i18n = inject(I18n);
  protected readonly VEREDICTO = VEREDICTO;
  protected readonly VEREDICTO_HUMANO = VEREDICTO_HUMANO;
  protected readonly humanos: VeredictoHumano[] = ['FIEL', 'MAS_DEBIL', 'DUDOSO'];
  protected readonly preguntas: { id: Pregunta; texto: Clave }[] = [
    { id: 'hipotesis', texto: 'pHipotesis' }, { id: 'definiciones', texto: 'pDefiniciones' },
    { id: 'fuerza', texto: 'pFuerza' }, { id: 'cuantificadores', texto: 'pCuantificadores' },
  ];
  protected readonly respuestas: { id: Respuesta; texto: Clave }[] = [
    { id: 'si', texto: 'rSi' }, { id: 'no', texto: 'rNo' }, { id: 'no_se', texto: 'rNoSe' },
  ];

  protected inv = signal<Inventario | null>(null);
  protected historial = signal<Verificacion[]>([]);
  protected ultima = computed(() => this.historial().at(-1) ?? null);
  protected revs = signal<Revision[]>([]);
  /** Definiciones propias escritas en el propio enunciado: se muestran enteras junto al teorema. */
  protected claves = computed(() => (this.inv()?.propias ?? []).filter(d => d.en_teorema).slice(0, 6));
  protected error = signal('');

  protected lista = signal<Record<Pregunta, Respuesta | undefined>>({
    hipotesis: undefined, definiciones: undefined, fuerza: undefined, cuantificadores: undefined,
  });
  protected veredicto = signal<VeredictoHumano | null>(null);
  protected revisor = signal(this.recordado());
  protected afiliacion = signal(this.recordado('afiliacion'));
  protected comentario = signal('');
  protected guardando = signal(false);
  protected guardada = signal(false);
  protected aviso = signal('');

  constructor() {
    effect(() => {
      const r = this.reto();
      this.inv.set(null);
      this.error.set('');
      this.api.inventario(r).then(v => this.inv.set(v)).catch(e => this.error.set((e as Error).message));
      this.api.historial(r).then(h => this.historial.set(h)).catch(() => this.historial.set([]));
      this.api.revisiones(r).then(x => this.revs.set(x)).catch(() => this.revs.set([]));
    });
  }

  protected responder(p: Pregunta, r: Respuesta) {
    this.lista.update(l => ({ ...l, [p]: r }));
  }

  protected async guardar() {
    this.aviso.set('');
    this.guardada.set(false);
    const v = this.veredicto();
    if (!v) { this.aviso.set(this.i18n.t('faltaVeredicto')); return; }
    if (this.revisor().trim().length < 2) { this.aviso.set(this.i18n.t('faltaNombre')); return; }
    this.guardando.set(true);
    try {
      const lista: Record<string, Respuesta> = {};
      for (const [k, r] of Object.entries(this.lista())) lista[k] = r ?? 'no_se';
      const rev = await this.api.revisar({
        reto: this.reto(), veredicto: v, revisor: this.revisor().trim(), afiliacion: this.afiliacion().trim(),
        comentario: this.comentario().trim(), lista,
      });
      this.revs.update(x => [...x, rev]);
      this.guardada.set(true);
      this.comentario.set('');
      this.recordar(this.revisor().trim(), this.afiliacion().trim());
    } catch (e) {
      this.aviso.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  /** El nombre y la afiliación se recuerdan en este navegador para la próxima revisión. */
  private recordado(campo: 'revisor' | 'afiliacion' = 'revisor'): string {
    try { return localStorage.getItem(`vmv-${campo}`) ?? ''; } catch { return ''; }
  }

  private recordar(revisor: string, afiliacion: string) {
    try {
      localStorage.setItem('vmv-revisor', revisor);
      localStorage.setItem('vmv-afiliacion', afiliacion);
    } catch { /* sin almacenamiento */ }
  }
}
