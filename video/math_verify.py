"""Vertex Math Verify Studio — video promocional (Manim CE), en español y en inglés.

Render (desde la carpeta de este archivo, con el venv de F:\\vertex-videos):
    manim -qh -p math_verify.py MathVerifyPromoES
    manim -qh -p math_verify.py MathVerifyPromoEN

No usa LaTeX: todo es Text con Unicode, para no depender de MiKTeX.
Cifras medidas en la PC de Denis (2 dic 2026): 23 retos, 9 familias completas,
1.347.810 declaraciones revisadas por nanoda, 0 errores. Catalan: 88.413 declaraciones.
"""
from manim import (
    DOWN, LEFT, RIGHT, UP, ORIGIN, UL, WHITE, Circle, Create, FadeIn, FadeOut, GrowFromCenter,
    LaggedStart, Line, NumberLine, RoundedRectangle, Scene, Text, Transform, VGroup, Write, Dot,
    Indicate, ReplacementTransform, Rectangle, always_redraw, ValueTracker, linear, smooth,
)

# Paleta de la app (papel cuadriculado, pizarra, tinta, verde)
PAPEL = "#eef1f4"
PIZARRA = "#1f3b4d"
TINTA = "#2f5bd3"
VERDE = "#1e8a5b"
ROJO = "#c2362f"
SUAVE = "#5b6b78"
LINEA = "#c9d3dc"
SERIF = "Georgia"
MONO = "Consolas"
SANS = "Segoe UI"

TEXTOS = {
    "es": {
        "gancho1": "OpenAI publicó 730 manuscritos de matemáticas",
        "gancho2": "escritos por una IA que no ha lanzado.",
        "gancho3": "Su propio catálogo dice:",
        "pregunta": "¿Quién revisa a la IA?",
        "catalan_t": "La constante de Catalan",
        "catalan_1": "Se sabe calcular desde hace más de 150 años.",
        "catalan_2": "¿Es una fracción? Nadie lo había podido demostrar.",
        "ia_dice": "La IA de OpenAI dice que lo demostró. Este es su enunciado en Lean:",
        "lean_nota": "«no es una fracción»",
        "auditoria": "Mi PC lo comprueba, sin fiarse de nadie",
        "s1": "¿Compila?", "d1": "más de 4.000 archivos de prueba",
        "s2": "¿Sin trampas?", "d2": "solo propext, Classical.choice, Quot.sound",
        "s3": "¿Mismo enunciado?", "d3": "coincide con el oficial",
        "s4": "¿Otro verificador?", "d4": "nanoda: 88.413 declaraciones",
        "nanoda": "nanoda: un segundo núcleo de Lean, escrito por otra persona, sin código en común",
        "res_t": "Hasta hoy, en una sola PC con Windows",
        "r1": "retos verificados", "r2": "familias completas",
        "r3": "declaraciones revisadas por nanoda", "r4": "errores",
        "n1": "23", "n2": "9", "n3": "1.347.810", "n4": "0",
        "honesto1": "Verde quiere decir: la prueba es correcta para el enunciado formal.",
        "honesto2": "Si ese enunciado dice lo que promete el artículo,",
        "honesto3": "lo decide un matemático. Para eso, la app les da herramientas:",
        "h1": "Inventario de definiciones", "h2": "Revisión firmada del enunciado",
        "h3": "Informe para repetirlo en su máquina",
        "lema": "La IA produce. Lean comprueba. Tu sistema audita.",
        "cierre": "Vertex Math Verify Studio · código abierto",
    },
    "en": {
        "gancho1": "OpenAI released 730 mathematics manuscripts",
        "gancho2": "written by an AI it has not launched.",
        "gancho3": "Its own catalogue says:",
        "pregunta": "Who checks the AI?",
        "catalan_t": "Catalan's constant",
        "catalan_1": "We have known how to compute it for over 150 years.",
        "catalan_2": "Is it a fraction? Nobody had managed to prove it isn't.",
        "ia_dice": "OpenAI's AI says it proved it. Here is its statement in Lean:",
        "lean_nota": "\u201cis not a fraction\u201d",
        "auditoria": "My PC checks it, trusting no one",
        "s1": "Compiles?", "d1": "over 4,000 proof files",
        "s2": "No cheating?", "d2": "only propext, Classical.choice, Quot.sound",
        "s3": "Same statement?", "d3": "matches the official one",
        "s4": "Second checker?", "d4": "nanoda: 88,413 declarations",
        "nanoda": "nanoda: a second Lean kernel, written by someone else, sharing no code",
        "res_t": "So far, on a single Windows PC",
        "r1": "challenges verified", "r2": "complete families",
        "r3": "declarations re-checked by nanoda", "r4": "errors",
        "n1": "23", "n2": "9", "n3": "1,347,810", "n4": "0",
        "honesto1": "Green means: the proof is correct for the formal statement.",
        "honesto2": "Whether that statement says what the paper promises",
        "honesto3": "is for a mathematician to decide. The app gives them tools:",
        "h1": "Definition inventory", "h2": "Signed statement review",
        "h3": "A report to repeat it on their machine",
        "lema": "AI produces. Lean checks. Your system audits.",
        "cierre": "Vertex Math Verify Studio · open source",
    },
}

# Sumas parciales de G = Σ (−1)^j / (2j+1)^2  →  0.9159655941…
G = 0.9159655941772190


def parciales(n: int) -> list[float]:
    s, out = 0.0, []
    for j in range(n):
        s += (-1) ** j / (2 * j + 1) ** 2
        out.append(s)
    return out


class _Promo(Scene):
    idioma = "es"

    def t(self, clave: str) -> str:
        return TEXTOS[self.idioma][clave]

    def texto(self, clave: str, size: int = 32, color: str = PIZARRA, font: str = SANS, **kw) -> Text:
        return Text(self.t(clave), font=font, font_size=size, color=color, **kw)

    def limpiar(self, t: float = 0.6):
        self.play(*[FadeOut(m) for m in self.mobjects if m is not self.fondo], run_time=t)

    # ------------------------------------------------------------------ escena completa
    def construct(self):
        self.camera.background_color = PAPEL
        self.fondo = self.cuadricula()
        self.add(self.fondo)
        self.gancho()
        self.catalan()
        self.enunciado()
        self.sellos()
        self.resultados()
        self.honestidad()
        self.cierre()

    def cuadricula(self) -> VGroup:
        lineas = VGroup()
        for x in range(-8, 9):
            lineas.add(Line([x, -4.5, 0], [x, 4.5, 0], stroke_width=1, color="#dde4ea"))
        for y in range(-5, 6):
            lineas.add(Line([-8, y, 0], [8, y, 0], stroke_width=1, color="#dde4ea"))
        return lineas

    # ------------------------------------------------------------------ 1. el gancho
    def gancho(self):
        l1 = self.texto("gancho1", 36)
        l2 = self.texto("gancho2", 36)
        bloque = VGroup(l1, l2).arrange(DOWN, buff=0.25).shift(UP * 1.4)
        self.play(FadeIn(l1, shift=UP * 0.2), run_time=1.0)
        self.play(FadeIn(l2, shift=UP * 0.2), run_time=1.0)
        l3 = self.texto("gancho3", 28, SUAVE).next_to(bloque, DOWN, buff=0.7)
        sello = Text("review: status: unchecked", font=MONO, font_size=34, color=ROJO)
        caja = RoundedRectangle(corner_radius=0.12, width=sello.width + 0.6, height=sello.height + 0.45,
                                stroke_color=ROJO, stroke_width=3).move_to(sello)
        etiqueta = VGroup(caja, sello).next_to(l3, DOWN, buff=0.35)
        self.play(FadeIn(l3), run_time=0.6)
        self.play(GrowFromCenter(etiqueta), run_time=0.8)
        self.wait(1.2)
        pregunta = self.texto("pregunta", 64, PIZARRA, font=SERIF, weight="BOLD")
        self.play(FadeOut(VGroup(bloque, l3, etiqueta), shift=UP * 0.3), run_time=0.7)
        self.play(Write(pregunta), run_time=1.4)
        self.wait(1.5)
        self.play(FadeOut(pregunta), run_time=0.6)

    # ------------------------------------------------------------------ 2. Catalan
    def catalan(self):
        titulo = self.texto("catalan_t", 44, PIZARRA, font=SERIF, weight="BOLD").to_edge(UP, buff=0.6)
        serie = Text("G  =  1  −  1/9  +  1/25  −  1/49  +  1/81  −  …", font=SERIF, font_size=40,
                     color=PIZARRA).next_to(titulo, DOWN, buff=0.5)
        self.play(FadeIn(titulo, shift=DOWN * 0.2), run_time=0.8)
        self.play(Write(serie), run_time=2.0)

        # recta: las sumas parciales saltan alrededor de G y se acercan
        recta = NumberLine(x_range=[0.86, 1.02, 0.02], length=11, color=SUAVE,
                           include_ticks=True, tick_size=0.06).shift(DOWN * 0.6)
        etq_g = Text("G = 0.9159655…", font=MONO, font_size=26, color=VERDE)
        marca_g = Line(recta.n2p(G) + UP * 0.35, recta.n2p(G) + DOWN * 0.35, color=VERDE, stroke_width=4)
        etq_g.next_to(marca_g, DOWN, buff=0.25)
        self.play(Create(recta), run_time=0.8)
        punto = Dot(recta.n2p(1.0), color=TINTA, radius=0.1)
        self.play(FadeIn(punto), run_time=0.3)
        for s in parciales(14)[1:]:
            self.play(punto.animate.move_to(recta.n2p(s)), run_time=0.28, rate_func=smooth)
        self.play(Create(marca_g), FadeIn(etq_g), run_time=0.7)

        c1 = self.texto("catalan_1", 28, SUAVE).to_edge(DOWN, buff=1.1)
        c2 = self.texto("catalan_2", 30, PIZARRA, weight="BOLD").next_to(c1, DOWN, buff=0.25)
        self.play(FadeIn(c1), run_time=0.7)
        self.play(FadeIn(c2), run_time=0.7)
        self.wait(2.2)
        self.limpiar()

    # ------------------------------------------------------------------ 3. el enunciado de OpenAI
    def enunciado(self):
        intro = self.texto("ia_dice", 30).to_edge(UP, buff=0.9)
        codigo = VGroup(
            Text("theorem catalan_irrational :", font=MONO, font_size=30, color=PIZARRA),
            Text("    Irrational (∑' j : ℕ, (-1 : ℝ) ^ j / ((2 * j + 1 : ℕ) : ℝ) ^ 2)",
                 font=MONO, font_size=26, color=PIZARRA, t2c={"Irrational": TINTA}),
        ).arrange(DOWN, aligned_edge=LEFT, buff=0.2)
        hoja = RoundedRectangle(corner_radius=0.15, width=codigo.width + 0.9, height=codigo.height + 0.8,
                                fill_color=WHITE, fill_opacity=1, stroke_color=LINEA, stroke_width=2)
        hoja.move_to(codigo)
        bloque = VGroup(hoja, codigo).move_to(ORIGIN + DOWN * 0.1)
        self.play(FadeIn(intro), run_time=0.8)
        self.play(FadeIn(hoja), run_time=0.4)
        self.play(Write(codigo), run_time=2.2)
        nota = self.texto("lean_nota", 30, TINTA, font=SERIF).next_to(bloque, DOWN, buff=0.5)
        self.play(Indicate(codigo[1], color=TINTA, scale_factor=1.04), FadeIn(nota), run_time=1.2)
        self.wait(1.8)
        self.limpiar()

    # ------------------------------------------------------------------ 4. los cuatro sellos
    def sellos(self):
        titulo = self.texto("auditoria", 40, PIZARRA, font=SERIF, weight="BOLD").to_edge(UP, buff=0.7)
        self.play(FadeIn(titulo, shift=DOWN * 0.2), run_time=0.8)
        xs = [-4.8, -1.6, 1.6, 4.8]
        y = 0.6
        guia = Line([xs[0], y, 0], [xs[-1], y, 0], color=LINEA, stroke_width=3)
        self.play(Create(guia), run_time=0.5)
        grupos = []
        for i, x in enumerate(xs, start=1):
            circ = Circle(radius=0.55, color=LINEA, stroke_width=4, fill_color=WHITE, fill_opacity=1).move_to([x, y, 0])
            num = Text(str(i), font=SANS, font_size=34, color=SUAVE).move_to(circ)
            preg = self.texto(f"s{i}", 28, PIZARRA, weight="BOLD").next_to(circ, DOWN, buff=0.35)
            det = Text(self.t(f"d{i}"), font=SANS, font_size=19, color=SUAVE)
            if det.width > 3.0:
                det.scale_to_fit_width(3.0)
            det.next_to(preg, DOWN, buff=0.2)
            grupos.append((circ, num, preg, det))
        self.play(LaggedStart(*[FadeIn(VGroup(c, n, p)) for c, n, p, _ in grupos], lag_ratio=0.15), run_time=1.2)
        for c, n, p, d in grupos:
            relleno = Circle(radius=0.55, color=VERDE, fill_color=VERDE, fill_opacity=1, stroke_width=4).move_to(c)
            check = Text("✓", font=SANS, font_size=40, color=WHITE).move_to(c)
            self.play(Transform(c, relleno), ReplacementTransform(n, check), FadeIn(d, shift=UP * 0.1), run_time=0.8)
            self.wait(0.5)
        nota = self.texto("nanoda", 22, TINTA).to_edge(DOWN, buff=0.8)
        self.play(FadeIn(nota), run_time=0.8)
        self.wait(2.5)
        self.limpiar()

    # ------------------------------------------------------------------ 5. resultados
    def resultados(self):
        titulo = self.texto("res_t", 36, PIZARRA, font=SERIF, weight="BOLD").to_edge(UP, buff=0.8)
        self.play(FadeIn(titulo), run_time=0.7)
        celdas = VGroup()
        for i, color in zip(range(1, 5), [VERDE, VERDE, PIZARRA, VERDE]):
            num = Text(self.t(f"n{i}"), font=SERIF, font_size=60, color=color, weight="BOLD")
            etq = Text(self.t(f"r{i}"), font=SANS, font_size=22, color=SUAVE)
            if etq.width > 3.2:
                etq.scale_to_fit_width(3.2)
            celdas.add(VGroup(num, etq).arrange(DOWN, buff=0.25))
        celdas.arrange_in_grid(rows=2, cols=2, buff=(1.6, 0.9)).shift(DOWN * 0.3)
        self.play(LaggedStart(*[FadeIn(c, shift=UP * 0.2) for c in celdas], lag_ratio=0.3), run_time=2.4)
        self.wait(2.5)
        self.limpiar()

    # ------------------------------------------------------------------ 6. honestidad + matemáticos
    def honestidad(self):
        l1 = self.texto("honesto1", 30, PIZARRA, weight="BOLD")
        l2 = self.texto("honesto2", 28)
        l3 = self.texto("honesto3", 28)
        bloque = VGroup(l1, l2, l3).arrange(DOWN, buff=0.3).to_edge(UP, buff=1.0)
        for m in (l1, l2, l3):
            if m.width > 12.5:
                m.scale_to_fit_width(12.5)
        self.play(FadeIn(l1), run_time=0.8)
        self.play(FadeIn(l2), FadeIn(l3), run_time=1.0)
        items = VGroup()
        for clave in ("h1", "h2", "h3"):
            marca = Rectangle(width=0.12, height=0.5, fill_color=TINTA, fill_opacity=1, stroke_width=0)
            txt = self.texto(clave, 30, PIZARRA)
            items.add(VGroup(marca, txt).arrange(RIGHT, buff=0.3))
        items.arrange(DOWN, aligned_edge=LEFT, buff=0.4).next_to(bloque, DOWN, buff=0.8)
        self.play(LaggedStart(*[FadeIn(i, shift=RIGHT * 0.2) for i in items], lag_ratio=0.35), run_time=1.8)
        self.wait(3.0)
        self.limpiar()

    # ------------------------------------------------------------------ 7. cierre
    def cierre(self):
        lema = self.texto("lema", 44, PIZARRA, font=SERIF, weight="BOLD")
        if lema.width > 12.5:
            lema.scale_to_fit_width(12.5)
        lema.shift(UP * 0.6)
        nombre = self.texto("cierre", 30, TINTA).next_to(lema, DOWN, buff=0.6)
        url = Text("github.com/Denisijcu/vertex-math-verify", font=MONO, font_size=26, color=SUAVE).next_to(nombre, DOWN, buff=0.3)
        firma = Text("Vertex Coders LLC", font=SERIF, font_size=28, color=PIZARRA).to_edge(DOWN, buff=0.7)
        self.play(Write(lema), run_time=2.0)
        self.play(FadeIn(nombre), FadeIn(url), run_time=1.0)
        self.play(FadeIn(firma), run_time=0.8)
        self.wait(3.0)


class MathVerifyPromoES(_Promo):
    idioma = "es"


class MathVerifyPromoEN(_Promo):
    idioma = "en"
