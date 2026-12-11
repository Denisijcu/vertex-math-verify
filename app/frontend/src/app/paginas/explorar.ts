import { LatexPipe } from '../latex';
import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Api, Area, Familia, SEMAFORO, Semaforo } from '../api';
import { I18n } from '../i18n';
import { SemaforoChip } from '../semaforo';

@Component({
  selector: 'vm-explorar',
  imports: [LatexPipe, FormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatSelectModule, MatProgressBarModule, SemaforoChip],
  template: `
    <h1>{{ i18n.t('h1Explorar') }}</h1>
    <p class="vm-suave">{{ i18n.t('explorarP') }}</p>

    <form class="filtros" (submit)="$event.preventDefault(); buscar()">
      <mat-form-field appearance="outline" class="campo-texto" subscriptSizing="dynamic">
        <mat-label>{{ i18n.t('buscar') }}</mat-label>
        <span matPrefix class="material-symbols-outlined pre" aria-hidden="true">search</span>
        <input matInput name="texto" [(ngModel)]="texto" (ngModelChange)="buscarLuego()" placeholder="riemann, kakeya, graph…" />
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ i18n.t('area') }}</mat-label>
        <mat-select name="area" [(ngModel)]="areaSel" (selectionChange)="buscar()">
          <mat-option value="">{{ i18n.t('todas') }}</mat-option>
          @for (a of areas(); track a.area) { <mat-option [value]="a.area">{{ a.area }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ i18n.t('estado') }}</mat-label>
        <mat-select name="semaforo" [(ngModel)]="semaforoSel" (selectionChange)="buscar()">
          <mat-option value="">{{ i18n.t('todos') }}</mat-option>
          @for (s of estados; track s) { <mat-option [value]="s">{{ i18n.t($any(SEMAFORO[s].texto)) }}</mat-option> }
        </mat-select>
      </mat-form-field>
    </form>

    @if (cargando()) { <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.t('cargando')" /> }
    @if (error()) { <p class="aviso" role="alert">{{ error() }}</p> }

    @if (!cargando() && !error()) {
      <p class="conteo vm-suave" aria-live="polite">
        {{ familias().length }} {{ i18n.t(familias().length === 1 ? 'familia1' : 'familiaN') }}
      </p>
      @if (familias().length === 0) {
        <div class="vacio vm-hoja">
          <p>{{ i18n.t('vacioExplorar') }}</p>
        </div>
      }
      <ul class="lista">
        @for (f of familias(); track f.familia) {
          <li>
            <a [routerLink]="['/familia', +f.familia]" class="fila vm-hoja">
              <span class="num">{{ f.familia }}</span>
              <span class="cuerpo">
                <span class="titulo" [innerHTML]="f.titulo | latex"></span>
                <span class="meta">{{ f.area }} · {{ f.num_manuscritos }} {{ i18n.t(f.num_manuscritos === 1 ? 'manuscrito1' : 'manuscritoN') }}
                  @if (f.retos.length) { · {{ f.retos.length }} {{ i18n.t(f.retos.length === 1 ? 'reto1' : 'retoN') }} }
                  @if (f.retos_vmf?.length) { · <span class="vmf">{{ i18n.t('vmfChipCorto', { b: f.retos_vmf!.length }) }}</span> }</span>
              </span>
              <vm-semaforo [color]="f.semaforo" />
            </a>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .filtros { display: grid; grid-template-columns: 2fr 1.3fr 1fr; gap: 12px; margin: 20px 0 8px; }
    .pre { margin: 0 4px 0 12px; color: var(--vm-suave); }
    .conteo { margin: 12px 0 8px; font-size: 0.9rem; }
    .aviso { background: #fbe9e8; border-left: 4px solid var(--vm-rojo); padding: 10px 14px; }
    .vacio { padding: 20px; }
    .lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
    .fila { display: grid; grid-template-columns: 52px 1fr auto; gap: 14px; align-items: center; padding: 12px 16px; text-decoration: none; color: inherit; }
    .fila:hover { border-color: var(--vm-tinta); }
    .num { font: 600 1.05rem var(--vm-serif); color: var(--vm-suave); font-variant-numeric: tabular-nums; }
    .cuerpo { display: flex; flex-direction: column; min-width: 0; }
    .titulo { font-weight: 600; }
    .meta { font-size: 0.85rem; color: var(--vm-suave); }
    @media (max-width: 720px) {
      .filtros { grid-template-columns: 1fr 1fr; }
      .campo-texto { grid-column: 1 / -1; }
      .fila { grid-template-columns: 40px 1fr; }
      .fila vm-semaforo { grid-column: 2; justify-self: start; }
      .vmf { color: #2c5684; }
    }
  `,
})
export class Explorar {
  private api = inject(Api);
  protected i18n = inject(I18n);
  /** Filtro de área que llega por la URL (?area=...) desde Inicio. */
  area = input<string>('');

  protected readonly SEMAFORO = SEMAFORO;
  protected estados: Semaforo[] = ['verde', 'parcial', 'amarillo', 'rojo', 'sin_verificar', 'gris'];
  protected texto = '';
  protected areaSel = '';
  protected semaforoSel = '';
  protected familias = signal<Familia[]>([]);
  protected areas = signal<Area[]>([]);
  protected cargando = signal(true);
  protected error = signal('');
  private espera?: ReturnType<typeof setTimeout>;

  constructor() {
    this.api.resumen().then(r => this.areas.set(r.areas)).catch(() => {});
    effect(() => { this.areaSel = this.area() ?? ''; this.buscar(); });
  }

  buscarLuego() {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.buscar(), 300);
  }

  async buscar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.familias.set(await this.api.familias({ texto: this.texto, area: this.areaSel, semaforo: this.semaforoSel }));
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }
}
