import { Injectable, inject } from '@angular/core';
import { I18n } from './i18n';

export type Semaforo = 'verde' | 'parcial' | 'amarillo' | 'rojo' | 'sin_verificar' | 'gris';

export interface Manuscrito { titulo: string; pdf: string; }

export interface Familia {
  familia: string;
  titulo: string;
  area: string;
  tiene_lean: boolean;
  retos: string[];
  retos_vmf?: string[];
  semaforo: Semaforo;
  veredictos: Record<string, string>;
  resumen: string;
  num_manuscritos?: number;
  manuscritos?: Manuscrito[];
  detalle_retos?: Reto[];
  revisiones?: Record<string, ResumenRevisiones>;
}

export interface Reto {
  reto: string;
  origen?: string;
  modulo_solucion: string;
  teoremas: string[];
  definiciones: string[];
  axiomas_permitidos: string[];
  enunciado?: string;
}

export interface Area { area: string; familias: number; con_lean: number; }

export interface Resumen {
  familias: number;
  manuscritos_pdf: number;
  familias_con_formalizacion_lean: number;
  retos_lean_totales: number;
  retos_verificados_aqui: number;
  veredicto_actual_por_reto: Record<string, number>;
  areas: Area[];
}

export interface Verificacion {
  id: string;
  reto: string;
  veredicto: string;
  explicacion: string;
  axiomas: Record<string, string[]>;
  enunciado_coincide: Record<string, boolean>;
  diferencias?: string[];
  inicio: string;
  fin: string;
  version?: string;
  segundo_nucleo?: SegundoNucleo;
}

/** Resultado del segundo verificador (nanoda, un núcleo de Lean independiente). */
export interface SegundoNucleo {
  estado: 'ok' | 'rechaza' | 'error' | 'no_disponible';
  nucleo: string;
  declaraciones?: number;
  mb?: number;
  detalle?: string;
}

export interface Progreso {
  paso: 'preparando' | 'compilando' | 'axiomas' | 'enunciado' | 'segundo' | 'terminado';
  actual: number;
  total: number;
  reintentos?: number;
  fallos_memoria?: number;
}

export interface Trabajo {
  trabajo: string;
  reto: string;
  estado: 'corriendo' | 'terminado' | 'error';
  inicio: string;
  progreso?: Progreso;
  resultado?: Verificacion;
  error?: string;
}

export interface EventoChat {
  tipo: 'texto' | 'herramienta' | 'error' | 'fin';
  texto?: string;
  nombre?: string;
  args?: Record<string, unknown>;
  mensaje?: string;
}

/** Una declaración del archivo del reto (definición, estructura, teorema...). */
export interface Declaracion {
  tipo: string; palabra: string; nombre: string; corto: string; doc: string; fuente: string; principal: boolean; en_teorema?: boolean;
}

export interface Inventario {
  reto: string;
  origen?: string;
  familia: { familia: string; titulo: string; area: string; resumen: string; manuscritos: Manuscrito[] } | null;
  teoremas: string[];
  imports: string[];
  principales: Declaracion[];
  propias: Declaracion[];
  externos: { nombre: string; veces: number; docs: string }[];
  axiomas_declarados: string[];
  lineas: number;
  alcance_openai: string;
}

export type VeredictoHumano = 'FIEL' | 'MAS_DEBIL' | 'DUDOSO';
export type Respuesta = 'si' | 'no' | 'no_se';

export interface Revision {
  id: string; reto: string; familia: string; veredicto: VeredictoHumano;
  lista: Record<string, Respuesta>; revisor: string; afiliacion: string; comentario: string;
  fecha: string; commit_openai_math: string; veredicto_maquina: string;
}

export interface ResumenRevisiones { total: number; conteo: Record<VeredictoHumano, number>; ultima: Revision | null; }

export interface Prioridad {
  reto: string; familia: string; titulo: string; area: string; maquina: string;
  definiciones_propias: number; famoso: boolean; revisiones: number; puntos: number;
}

/** Color de cada veredicto humano. */
export const VEREDICTO_HUMANO: Record<VeredictoHumano, Semaforo> = { FIEL: 'verde', MAS_DEBIL: 'rojo', DUDOSO: 'amarillo' };

export class ErrorApi extends Error {}

/** Llamadas al backend FastAPI. Todo pasa por /api. */
@Injectable({ providedIn: 'root' })
export class Api {
  private i18n = inject(I18n);
  private async pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
    let r: Response;
    try {
      r = await fetch(`/api${ruta}`, init);
    } catch {
      throw new ErrorApi(this.i18n.t('errBackend'));
    }
    if (!r.ok) {
      let detalle = `Error ${r.status}`;
      try { detalle = (await r.json()).detail ?? detalle; } catch { /* sin cuerpo JSON */ }
      throw new ErrorApi(detalle);
    }
    return r.json() as Promise<T>;
  }

  resumen() { return this.pedir<Resumen>('/resumen'); }
  familias(q: { texto?: string; area?: string; semaforo?: string; solo_lean?: boolean }) {
    const p = new URLSearchParams();
    if (q.texto) p.set('texto', q.texto);
    if (q.area) p.set('area', q.area);
    if (q.semaforo) p.set('semaforo', q.semaforo);
    if (q.solo_lean) p.set('solo_lean', 'true');
    return this.pedir<Familia[]>(`/familias?${p}`);
  }
  familia(n: number | string) { return this.pedir<Familia>(`/familias/${n}`); }
  enunciado(reto: string) { return this.pedir<Reto>(`/retos/${encodeURIComponent(reto)}/enunciado`); }
  historial(reto = '') { return this.pedir<Verificacion[]>(`/historial${reto ? `?reto=${encodeURIComponent(reto)}` : ''}`); }
  verificaciones() { return this.pedir<{ trabajos: Trabajo[]; ocupado: string | null }>('/verificaciones'); }
  verificar(reto: string) {
    return this.pedir<{ trabajo: string }>('/verificaciones', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reto }),
    });
  }
  trabajo(id: string) { return this.pedir<Trabajo>(`/verificaciones/${id}`); }
  modelos() { return this.pedir<{ disponible: boolean; modelos: string[]; mensaje?: string }>(`/modelos?idioma=${this.i18n.idioma()}`); }
  pdfUrl(ruta: string) { return `/api/pdf?ruta=${encodeURIComponent(ruta)}`; }

  // para matemáticos
  inventario(reto: string) { return this.pedir<Inventario>(`/retos/${encodeURIComponent(reto)}/inventario`); }
  revisiones(reto = '') { return this.pedir<Revision[]>(`/revisiones${reto ? `?reto=${encodeURIComponent(reto)}` : ''}`); }
  revisar(datos: { reto: string; veredicto: VeredictoHumano; revisor: string; afiliacion: string; comentario: string; lista: Record<string, Respuesta> }) {
    return this.pedir<Revision>('/revisiones', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...datos, idioma: this.i18n.idioma() }),
    });
  }
  prioridades() { return this.pedir<Prioridad[]>('/prioridades'); }
  informeUrl(reto: string) { return `/api/retos/${encodeURIComponent(reto)}/informe?idioma=${this.i18n.idioma()}`; }
  exportarUrl() { return '/api/revisiones/exportar'; }

  /** Chat con el agente: POST + lectura del flujo SSE (EventSource solo admite GET). */
  async chat(mensajes: { role: string; content: string }[], modelo: string,
             alEvento: (e: EventoChat) => void, senal: AbortSignal): Promise<void> {
    let r: Response;
    try {
      r = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensajes, modelo, idioma: this.i18n.idioma() }), signal: senal,
      });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      throw new ErrorApi(this.i18n.t('errBackend'));
    }
    const lector = r.body!.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await lector.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i: number;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const bloque = buf.slice(0, i); buf = buf.slice(i + 2);
        if (bloque.startsWith('data: ')) alEvento(JSON.parse(bloque.slice(6)));
      }
    }
  }
}

/** Claves de texto del semáforo (ver i18n.ts). */
export const SEMAFORO: Record<Semaforo, { texto: string; ayuda: string }> = {
  verde: { texto: 'sVerde', ayuda: 'sVerdeA' },
  parcial: { texto: 'sParcial', ayuda: 'sParcialA' },
  amarillo: { texto: 'sAmarillo', ayuda: 'sAmarilloA' },
  rojo: { texto: 'sRojo', ayuda: 'sRojoA' },
  sin_verificar: { texto: 'sSinVer', ayuda: 'sSinVerA' },
  gris: { texto: 'sGris', ayuda: 'sGrisA' },
};

/** Color de cada veredicto; el texto sale de I18n.veredicto(). */
export const VEREDICTO: Record<string, { color: Semaforo }> = {
  VERIFICADO: { color: 'verde' },
  VERIFICADO_SIN_ENUNCIADO: { color: 'amarillo' },
  PENDIENTE_REVERIFICAR: { color: 'amarillo' },
  ENUNCIADO_DISTINTO: { color: 'rojo' },
  CON_SORRY: { color: 'rojo' },
  AXIOMAS_EXTRA: { color: 'rojo' },
  FALLO_BUILD: { color: 'rojo' },
  TIMEOUT: { color: 'amarillo' },
  ERROR: { color: 'rojo' },
  RECHAZADO_SEGUNDO_NUCLEO: { color: 'rojo' },
};
