import { Component, inject } from '@angular/core';
import { I18n } from './i18n';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a class="saltar" href="#principal">{{ i18n.t('saltar') }}</a>
    <header class="barra">
      <a routerLink="/" class="marca" [attr.aria-label]="i18n.t('marcaAria')">
        <span class="logo" aria-hidden="true">∀</span>
        <span class="nombre">Math Verify <span class="studio">Studio</span></span>
      </a>
      <nav [attr.aria-label]="i18n.t('navSecciones')">
        <a routerLink="/" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }">
          <span class="material-symbols-outlined" aria-hidden="true">home</span><span class="et">{{ i18n.t('navInicio') }}</span></a>
        <a routerLink="/explorar" routerLinkActive="activo">
          <span class="material-symbols-outlined" aria-hidden="true">travel_explore</span><span class="et">{{ i18n.t('navExplorar') }}</span></a>
        <a routerLink="/agente" routerLinkActive="activo">
          <span class="material-symbols-outlined" aria-hidden="true">forum</span><span class="et">{{ i18n.t('navAgente') }}</span></a>
        <a routerLink="/matematicos" routerLinkActive="activo">
          <span class="material-symbols-outlined" aria-hidden="true">school</span><span class="et">{{ i18n.t('navMate') }}</span></a>
        <a routerLink="/historial" routerLinkActive="activo">
          <span class="material-symbols-outlined" aria-hidden="true">fact_check</span><span class="et">{{ i18n.t('navHistorial') }}</span></a>
      </nav>
      <div class="idioma" role="group" [attr.aria-label]="i18n.t('idiomaAria')">
        <button type="button" [attr.aria-pressed]="i18n.idioma() === 'es'" (click)="i18n.cambiar('es')" lang="es">ES</button>
        <button type="button" [attr.aria-pressed]="i18n.idioma() === 'en'" (click)="i18n.cambiar('en')" lang="en">EN</button>
      </div>
    </header>
    <main id="principal" tabindex="-1"><router-outlet /></main>
    <footer class="pie">
      <span>{{ i18n.t('pie') }} <a href="https://github.com/openai/math" target="_blank" rel="noopener">openai/math</a> (Apache-2.0)</span>
    </footer>
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100vh; }
    .saltar { position: absolute; left: -999px; top: 8px; background: #fff; padding: 8px 12px; z-index: 10; }
    .saltar:focus { left: 8px; }
    .barra { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px clamp(16px, 4vw, 40px);
      background: var(--vm-pizarra); color: #fff; position: sticky; top: 0; z-index: 5; }
    .marca { display: flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; }
    .logo { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 6px; background: #fff; color: var(--vm-pizarra);
      font: 700 22px var(--vm-serif); }
    .nombre { font: 600 1.15rem var(--vm-serif); }
    .studio { font-weight: 400; opacity: 0.75; }
    nav { display: flex; gap: 4px; margin-left: auto; }
    .idioma { display: flex; border: 1px solid rgba(255,255,255,0.35); border-radius: 6px; overflow: hidden; }
    .idioma button { background: transparent; color: #dbe5ee; border: 0; padding: 6px 10px; font: 600 0.82rem var(--vm-sans); cursor: pointer; }
    .idioma button[aria-pressed='true'] { background: #fff; color: var(--vm-pizarra); }
    nav a { display: flex; align-items: center; gap: 6px; color: #dbe5ee; text-decoration: none; padding: 8px 12px; border-radius: 6px; font-size: 0.95rem; }
    nav a:hover { background: rgba(255,255,255,0.08); color: #fff; }
    nav a.activo { background: #fff; color: var(--vm-pizarra); font-weight: 600; }
    main { flex: 1; width: 100%; max-width: 1180px; margin: 0 auto; padding: clamp(20px, 4vw, 40px) clamp(16px, 4vw, 40px) 48px; box-sizing: border-box; }
    main:focus { outline: none; }
    .pie { padding: 16px clamp(16px, 4vw, 40px); font-size: 0.85rem; color: var(--vm-suave); border-top: 1px solid var(--vm-linea); background: rgba(255,255,255,0.6); }
    @media (max-width: 720px) {
      .et { display: none; }
      nav a { padding: 8px 10px; }
      .studio { display: none; }
    }
    /* Móvil: con cinco secciones y el selector ES/EN no cabe el nombre; queda solo el logo. */
    @media (max-width: 480px) {
      .barra { gap: 8px; }
      .nombre { display: none; }
      nav { gap: 0; }
      nav a { padding: 8px 7px; }
      .idioma button { padding: 6px 7px; }
    }
  `,
})
export class App {
  protected i18n = inject(I18n);
}
