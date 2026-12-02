import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Location } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { Api } from '../api';
import { Clave, I18n } from '../i18n';

interface Burbuja {
  rol: 'user' | 'assistant';
  texto: string;
  html?: SafeHtml;
  herramientas: string[];
  error?: boolean;
}

const NOMBRES: Record<string, Clave> = {
  resumen_repo: 'hResumen',
  buscar_resultados: 'hBuscar',
  ver_familia: 'hFamilia',
  leer_enunciado_lean: 'hEnunciado',
  historial_verificaciones: 'hHistorial',
};

@Component({
  selector: 'vm-agente',
  imports: [FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <div class="cabeza">
      <div>
        <h1>{{ i18n.t('h1Agente') }}</h1>
        <p class="vm-suave">{{ i18n.t('agenteP') }}</p>
      </div>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="modelo">
        <mat-label>{{ i18n.t('modeloLM') }}</mat-label>
        <mat-select [(ngModel)]="modelo" [disabled]="!modelos().length">
          @for (m of modelos(); track m) { <mat-option [value]="m">{{ m }}</mat-option> }
        </mat-select>
        <mat-hint>{{ i18n.t('modeloAyuda') }}</mat-hint>
      </mat-form-field>
    </div>

    @if (avisoModelos()) { <p class="aviso ambar" role="status">{{ avisoModelos() }}</p> }

    <div class="chat vm-hoja" #chat aria-live="polite">
      @if (!burbujas().length) {
        <div class="vacio">
          <p>{{ i18n.t('pruebaUna') }}</p>
          <div class="sugerencias">
            @for (s of sugerencias(); track s) {
              <button mat-stroked-button type="button" (click)="enviar(s)">{{ s }}</button>
            }
          </div>
          <p class="vm-suave consejo">{{ i18n.t('consejo') }}</p>
        </div>
      }
      @for (b of burbujas(); track $index) {
        <div class="burbuja" [class.yo]="b.rol === 'user'" [class.error]="b.error">
          @for (h of b.herramientas; track $index) {
            <span class="herr"><span class="material-symbols-outlined" aria-hidden="true">build</span>{{ h }}</span>
          }
          @if (b.html) { <div class="md" [innerHTML]="b.html"></div> }
          @else if (b.texto) { <p>{{ b.texto }}</p> }
          @else if (b.rol === 'assistant' && pensando()) { <p class="vm-suave">{{ i18n.t('pensando') }}</p> }
        </div>
      }
    </div>

    <form class="entrada" (submit)="$event.preventDefault(); enviar(texto)">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="campo">
        <mat-label>{{ i18n.t('tuPregunta') }}</mat-label>
        <textarea matInput name="texto" [(ngModel)]="texto" rows="2" (keydown.enter)="alEnter($event)"
          [placeholder]="i18n.t('placeholderAgente')"></textarea>
      </mat-form-field>
      @if (pensando()) {
        <button mat-stroked-button type="button" (click)="detener()">{{ i18n.t('detener') }}</button>
      } @else {
        <button mat-flat-button type="submit" [disabled]="!texto.trim()">{{ i18n.t('enviar') }}</button>
      }
    </form>
  `,
  styles: `
    .cabeza { display: flex; justify-content: space-between; gap: 20px; align-items: flex-end; flex-wrap: wrap; margin-bottom: 12px; }
    .cabeza p { margin: 0; }
    .modelo { min-width: 280px; }
    .aviso.ambar { background: #fbf1df; border-left: 4px solid var(--vm-ambar); padding: 10px 14px; }
    .chat { min-height: 380px; max-height: 62vh; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 14px; }
    .vacio .sugerencias { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .consejo { font-size: 0.88rem; }
    .burbuja { max-width: 78ch; display: flex; flex-direction: column; gap: 6px; }
    .burbuja.yo { align-self: flex-end; background: var(--vm-pizarra); color: #fff; padding: 10px 14px; border-radius: 12px 12px 2px 12px; }
    .burbuja.yo p { margin: 0; }
    .burbuja.error { color: var(--vm-rojo); }
    .herr { display: inline-flex; gap: 6px; align-items: center; font-size: 0.82rem; color: var(--vm-suave);
      background: #f2f5f8; border-radius: 999px; padding: 2px 10px 2px 8px; align-self: flex-start; }
    .herr .material-symbols-outlined { font-size: 16px; vertical-align: 0; }
    .md { line-height: 1.6; }
    .md :first-child { margin-top: 0; }
    .md pre { background: #f5f8fb; border: 1px solid var(--vm-linea); padding: 12px; border-radius: 6px; overflow-x: auto; }
    .entrada { display: flex; gap: 12px; align-items: center; margin-top: 12px; }
    .campo { flex: 1; }
  `,
})
export class Agente {
  private api = inject(Api);
  protected i18n = inject(I18n);
  private san = inject(DomSanitizer);
  private location = inject(Location);
  /** Pregunta que llega por la URL desde una ficha ("Explícamelo en español"). */
  pregunta = input<string>('');
  private chat = viewChild<ElementRef<HTMLElement>>('chat');

  protected modelos = signal<string[]>([]);
  protected avisoModelos = signal('');
  protected modelo = '';
  protected texto = '';
  protected burbujas = signal<Burbuja[]>([]);
  protected pensando = signal(false);
  private control?: AbortController;
  private usada = false;

  protected sugerencias = computed(() => [this.i18n.t('sug1'), this.i18n.t('sug2'), this.i18n.t('sug3'), this.i18n.t('sug4')]);

  constructor() {
    this.api.modelos().then(m => {
      this.modelos.set(m.modelos);
      if (m.modelos.length) {
        // Para explicar matemáticas hace falta un modelo grande: Gemma 4 12B primero si está.
        this.modelo = m.modelos.find(x => /gemma/i.test(x)) ?? m.modelos.find(x => /q8/i.test(x)) ?? m.modelos[0];
      } else {
        this.avisoModelos.set(m.mensaje ?? this.i18n.t('sinModelos'));
      }
    }).catch(e => this.avisoModelos.set((e as Error).message));

    effect(() => {
      const p = this.pregunta();
      if (p && !this.usada) {
        this.usada = true;
        // se quita la pregunta de la dirección sin navegar (navegar recrearía la página)
        this.location.replaceState('/agente');
        queueMicrotask(() => this.enviar(p));
      }
    });
    inject(DestroyRef).onDestroy(() => this.control?.abort());
  }

  alEnter(ev: Event) {
    const k = ev as KeyboardEvent;
    if (!k.shiftKey) { k.preventDefault(); this.enviar(this.texto); }
  }

  detener() { this.control?.abort(); }

  async enviar(texto: string) {
    texto = texto.trim();
    if (!texto || this.pensando()) return;
    this.texto = '';
    const historia = this.burbujas().filter(b => !b.error && b.texto).map(b => ({ role: b.rol, content: b.texto }));
    this.burbujas.update(b => [...b, { rol: 'user', texto, herramientas: [] },
      { rol: 'assistant', texto: '', herramientas: [] }]);
    this.pensando.set(true);
    this.control = new AbortController();
    this.bajar();
    const actualizar = (f: (b: Burbuja) => Burbuja) =>
      this.burbujas.update(bs => [...bs.slice(0, -1), f(bs[bs.length - 1])]);
    try {
      await this.api.chat([...historia, { role: 'user', content: texto }], this.modelo, ev => {
        if (ev.tipo === 'herramienta') actualizar(b => ({ ...b, herramientas: [...b.herramientas, NOMBRES[ev.nombre!] ? this.i18n.t(NOMBRES[ev.nombre!]) : ev.nombre!] }));
        if (ev.tipo === 'texto') actualizar(b => ({ ...b, texto: ev.texto ?? '', html: this.md(ev.texto ?? '') }));
        if (ev.tipo === 'error') actualizar(b => ({ ...b, texto: ev.mensaje ?? 'Error', error: true }));
        this.bajar();
      }, this.control.signal);
      actualizar(b => b.texto ? b : { ...b, texto: this.i18n.t('detenido'), error: true });
    } catch (e) {
      actualizar(b => ({ ...b, texto: (e as Error).message, error: true }));
    } finally {
      this.pensando.set(false);
    }
  }

  private md(t: string): SafeHtml {
    return this.san.bypassSecurityTrustHtml(DOMPurify.sanitize(marked.parse(t, { async: false }) as string));
  }

  private bajar() {
    queueMicrotask(() => { const el = this.chat()?.nativeElement; if (el) el.scrollTop = el.scrollHeight; });
  }
}
