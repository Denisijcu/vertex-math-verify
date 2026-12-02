import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import katex from 'katex';

/** Escapa el texto normal: solo las fórmulas pasan como HTML (lo genera KaTeX). */
function escapar(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Fórmulas entre $…$ (también la forma $`…`$ que usa OpenAI en algunos títulos). */
const FORMULA = /\$`?([^$]+?)`?\$/g;

/**
 * Muestra los textos de OpenAI con las fórmulas LaTeX dibujadas, sin depender de internet.
 * Si una fórmula no se puede dibujar, se deja tal cual en vez de romper la página.
 */
@Pipe({ name: 'latex' })
export class LatexPipe implements PipeTransform {
  private san = inject(DomSanitizer);

  transform(texto: string | null | undefined): SafeHtml {
    if (!texto) return '';
    let html = '';
    let desde = 0;
    for (const m of texto.matchAll(FORMULA)) {
      html += escapar(texto.slice(desde, m.index));
      try {
        html += katex.renderToString(m[1], { throwOnError: false, output: 'html', strict: 'ignore' });
      } catch {
        html += escapar(m[0]);
      }
      desde = (m.index ?? 0) + m[0].length;
    }
    html += escapar(texto.slice(desde));
    return this.san.bypassSecurityTrustHtml(html);
  }
}
