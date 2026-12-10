#!/usr/bin/env python3
"""
Tarjeta de cumpleaños: lirios en arte ASCII que crecen y florecen sobre un fondo
negro carbón, con los colores de la foto original, y un mensaje: «Feliz Cumpleaños»
en Playfair Display color crema y el nombre en DM Serif Display color rosa.

Primero crecen los tallos y las hojas desde la raíz, luego salen los capullos y
se abren poco a poco hasta formar las flores. Cuando el 4.º capullo empieza a
abrirse aparece el mensaje, letra por letra, arriba del ramo. La ventana es
vertical, pensada para verse en celular.

Al final aparece un botón de vidrio que dice «Para ti»: al presionarlo sale un
gatito desde el centro, que va creciendo mientras suena la canción. Un clic más
lo cierra.

Requisito:  pip install pygame-ce
Archivos:   junto a este script deben estar
              · lirios.png                      (la foto)
              · PlayfairDisplay[wght].ttf       (fuente del 1.er renglón, de Google Fonts)
              · DMSerifDisplay-Regular.ttf      (fuente del nombre, de Google Fonts)
              · gatito.png                      (la sorpresa)
              · happy_birthday_trompetas.wav    (la canción)
            (otra foto:  python lirios_ascii.py mi_foto.png)
Teclas:     ENTER sorpresa  ·  R repetir  ·  ESPACIO pausa  ·  F pantalla completa  ·  ESC salir

Cómo funciona:
  1. La foto se reduce a una rejilla. Cada celda toma un carácter según su brillo
     ( .:-=+*#%@ ) y el color promedio de esa zona de la foto.
  2. Cada flor y capullo se reconoce partiendo de unos puntos dentro de ella
     (las «semillas») y extendiéndose por las celdas con color de pétalo.
  3. Tallos y hojas aparecen según su distancia a la raíz medida A LO LARGO de la
     planta, así crecen de abajo hacia arriba siguiendo cada rama.
  4. Un capullo es la misma flor con sus caracteres juntos en forma de huso; al
     abrirse, cada carácter gira y se aleja de la base hasta su lugar final.
  5. En el mensaje cada letra sube, pasa de borrosa a nítida y se acomoda con un
     rebote; el primer renglón entra en cascada y el nombre se abre desde el centro.
"""

import heapq
import math
import os
import random
import sys
from colorsys import hsv_to_rgb, rgb_to_hsv

os.environ.setdefault("PYGAME_HIDE_SUPPORT_PROMPT", "1")
os.environ.setdefault("SDL_VIDEO_CENTERED", "1")      # abrir la ventana centrada
try:
    import pygame
except ImportError:
    sys.exit("Falta pygame. Instálalo con:  pip install pygame-ce")


# ──────────────────────────────── Ajustes ────────────────────────────────
FOTO = "lirios.png"
COLUMNAS = 120            # más columnas = más detalle y letras más pequeñas
FPS = 60
TITULO = "Lirios"

# Tiempos de la animación, en segundos
T_TALLOS = 4.5            # tallos y hojas completos
T_CAPULLO = 1.3           # lo que tarda cada capullo en salir
T_PAUSA = 0.4             # espera entre los tallos completos y la primera flor
T_APERTURA = 3.2          # lo que tarda cada flor en abrirse
DESFASE = 0.9             # separación entre una flor y la siguiente

# Forma del capullo antes de abrirse
CAPULLO_LARGO = 0.8       # largo del capullo comparado con la flor abierta
CAPULLO_ANCHO = 0.28      # qué tan juntos están los pétalos (1 = abiertos)

# Apariencia
UMBRAL_FONDO = 12         # brillo (0-255) por debajo del cual la foto es fondo
BRILLO_MINIMO = 0.5       # aclara los colores muy oscuros de las flores (0-1)
BRILLO_HOJAS = 0.62       # lo mismo para tallos y hojas, que en la foto son muy oscuros
VIVEZA = 1.1              # cuánto se intensifican los colores de las flores
TAMANO_LETRA = 1.25       # tamaño de las letras respecto a su celda
RAMPA = " .:-=+*#%@"      # caracteres de menos a más "tinta"
PROPORCION = 0.5          # ancho / alto de cada carácter
FONDO_CENTRO = (40, 39, 42)     # negro carbón, un poco más claro al centro...
FONDO_BORDE = (21, 21, 23)      # ...y más oscuro en las orillas

# Al terminar de florecer
BALANCEO = 2.2            # cuánto se mece la punta (en anchos de carácter)
PERIODO_BALANCEO = 6.5
RIGIDEZ = 1.6             # mayor que 1: la parte baja se mueve todavía menos
RESPLANDOR_MIN = 0.45     # intensidad del resplandor (0 = apagado, 1 = completo)
RESPLANDOR_MAX = 0.80
PERIODO_RESPLANDOR = 4.5

# Mensaje final: el 1.er renglón en Playfair Display y el nombre en DM Serif Display
# (sus .ttf junto a este archivo)
MENSAJE = ("Feliz Cumpleaños", "Chaparita")
FUENTE_NOMBRE = "DMSerifDisplay-Regular.ttf"
MENSAJE_ARRIBA = True     # True: mensaje arriba y ramo abajo · False: ramo arriba y mensaje abajo
COLOR_TEXTO = (250, 240, 220)   # crema: «Feliz Cumpleaños» (y el texto del botón)
COLOR_NOMBRE = (244, 130, 168)  # rosa como el de los lirios: el nombre
OPACIDAD_TEXTO = 0.85     # 1 = totalmente opaco; menos = se transparenta un poco
TAMANO_NOMBRE = 1.3       # el segundo renglón, respecto al primero
ESPACIO_RENGLONES = 0.22  # separación entre renglones (respecto al alto de las letras)
RESPLANDOR_TEXTO = 0.0    # brillo alrededor de las letras (0 = sin brillo; prueba 0.5)
DESTELLOS = 0             # estrellitas alrededor del mensaje (0 = ninguna; prueba 22)
MENSAJE_AL_ABRIR = 4      # el mensaje empieza cuando el 4.º capullo (en el orden en que salen) se abre
T_DESLIZAR = 1.8          # lo que tarda el ramo en hacer lugar (en pantalla horizontal)
T_LETRA = 0.9             # lo que tarda cada letra en aparecer y acomodarse
PASO_LETRA = 0.07         # tiempo entre una letra y la siguiente

# Sorpresa: botón de vidrio debajo del mensaje; al presionarlo sale el gatito y suena la canción
IMAGEN_SORPRESA = "gatito.png"
CANCION = "happy_birthday_trompetas.wav"   # si no está, se usa cualquier audio de la carpeta
TEXTO_BOTON = "Para ti"
TAMANO_BOTON = 0.058      # alto del botón respecto al lado menor de la ventana
COLOR_BOTON = (250, 240, 220)       # crema: el tono del vidrio
OPACIDAD_BOTON = 0.22     # qué tan lechoso es el vidrio (0 = transparente, 1 = opaco)
TAMANO_GATITO = 0.88      # ancho máximo del gatito respecto al de la ventana
OSCURECER = 0.0           # cuánto se oscurece la tarjeta detrás del gatito (0 = nada)

# Partes de la foto, en píxeles de la foto original (864 × 1376).
#   base: donde la flor o el capullo se une al tallo
#   punta: hacia dónde apunta el capullo
#   semillas: puntos dentro de la flor desde donde se reconoce su forma
#   ancho: (capullos) distancia máxima a su eje; evita que tomen pétalos de una flor vecina
#   adelanto: (flores) cuántos segundos antes de su turno se abre
TAMANO_REFERENCIA = (864, 1376)
RAIZ = (288, 1370)
ELEMENTOS = [
    dict(nombre="lirio de abajo", abre=True, base=(505, 893), punta=(690, 745),
         semillas=[(600, 830), (450, 830), (750, 840), (570, 980), (640, 700), (700, 900)]),
    dict(nombre="lirio izquierdo", abre=True, base=(305, 645), punta=(278, 385),
         semillas=[(260, 470), (120, 460), (380, 420), (330, 600), (240, 350), (60, 640)]),
    dict(nombre="lirio de arriba", abre=True, adelanto=0.5, base=(440, 378), punta=(540, 105),
         semillas=[(560, 170), (650, 270), (430, 240), (600, 340), (520, 230), (470, 330)]),
    dict(nombre="capullo alto", abre=False, base=(342, 325), punta=(300, 22), ancho=52,
         semillas=[(310, 60), (320, 160), (335, 280)]),
    dict(nombre="capullo derecho", abre=False, base=(512, 547), punta=(728, 388), ancho=50,
         semillas=[(560, 500), (650, 440), (710, 400)]),
]

VECINOS = [(-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1)]


# ─────────────────────────── Utilidades generales ────────────────────────
def suave(a, b, x):
    """Pasa de 0 a 1 suavemente cuando x va de a hasta b (smoothstep)."""
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def salida_suave(x):
    """Arranca rápido y frena al final (ease-out)."""
    x = min(1.0, max(0.0, x))
    return 1 - (1 - x) ** 3


def mezclar(color1, color2, t):
    return tuple(round(a + (b - a) * t) for a, b in zip(color1, color2))


def angulo_relativo(a):
    """Lleva un ángulo al rango (-pi, pi]."""
    return (a + math.pi) % (2 * math.pi) - math.pi


def paso(dx, dy):
    """Largo de un paso entre celdas vecinas (una celda mide PROPORCION de ancho y 1 de alto)."""
    return math.hypot(dx * PROPORCION, dy)


# ───────────────────────────── Leer la foto ──────────────────────────────
def a_bytes(superficie):
    convertir = getattr(pygame.image, "tobytes", None) or pygame.image.tostring
    return convertir(superficie, "RGB")


def cargar_foto(ruta):
    foto = pygame.image.load(ruta)
    rgb = pygame.Surface(foto.get_size(), 0, 32)     # fondo negro, sin transparencias
    rgb.blit(foto, (0, 0))
    return rgb


def tipo_de_color(r, g, b):
    """'petalo' (rosa, rojo, blanco), 'crema' (base de las flores, capullos y también
    el lado iluminado de los tallos) o None (verde olivo oscuro de tallos y hojas)."""
    h, s, v = rgb_to_hsv(r / 255, g / 255, b / 255)
    h *= 360
    if v < 0.22:
        return None
    if h >= 290 or h <= 36 or (s < 0.20 and v > 0.60):
        return "petalo"
    if h <= 50 and v >= 0.55:
        return "crema"
    return None


def color_de_flor(r, g, b):
    """Color de la foto, un poco más vivo y sin tonos demasiado oscuros."""
    h, s, v = rgb_to_hsv(r / 255, g / 255, b / 255)
    s = min(1.0, s * VIVEZA)
    v = max(v, v + (BRILLO_MINIMO - v) * 0.8)
    return tuple(round(c * 255) for c in hsv_to_rgb(h, s, v))


def color_de_hoja(r, g, b):
    """Tallos y hojas son verde olivo muy oscuro en la foto: al aclararlos se verían
    amarillos, así que además se corre su tono un poco hacia el verde."""
    h, s, v = rgb_to_hsv(r / 255, g / 255, b / 255)
    if s < 0.15 or not 0.05 < h < 0.45:      # brillos blanquecinos o tonos sueltos
        h, s = 0.25, max(s, 0.15)
    else:
        h += (0.27 - h) * 0.6 if h < 0.27 else 0.0
        s = max(s, 0.45)
    v = max(v, v + (BRILLO_HOJAS - v) * 0.85)
    return tuple(round(c * 255) for c in hsv_to_rgb(h, s, v))


def caracter_para(r, g, b, curva):
    """Más luz en la foto = carácter con más tinta. `curva` < 1 hace más densos los oscuros."""
    luz = 0.299 * r + 0.587 * g + 0.114 * b
    nivel = max(0.0, (luz - UMBRAL_FONDO) / (255 - UMBRAL_FONDO)) ** curva
    return RAMPA[1 + min(len(RAMPA) - 2, int(nivel * (len(RAMPA) - 1)))]


# ─────────────────────── Análisis de la planta (una vez) ─────────────────
class Planta:
    """Qué carácter y color va en cada celda, a qué parte pertenece y cuándo aparece."""

    def __init__(self, foto):
        ancho_foto, alto_foto = foto.get_size()
        self.cols = cols = COLUMNAS
        self.filas = filas = max(1, round(cols * alto_foto / ancho_foto * PROPORCION))
        datos = a_bytes(pygame.transform.smoothscale(foto, (cols, filas)))

        # 1) Celdas que no son fondo
        color = {}
        for y in range(filas):
            for x in range(cols):
                i = (y * cols + x) * 3
                r, g, b = datos[i], datos[i + 1], datos[i + 2]
                if 0.299 * r + 0.587 * g + 0.114 * b >= UMBRAL_FONDO:
                    color[(x, y)] = (r, g, b)
        self._quitar_motas(color)
        if not color:
            sys.exit("La foto parece estar vacía: todo quedó como fondo negro.")
        dentro = lambda x, y: 0 <= x < cols and 0 <= y < filas  # noqa: E731

        def a_celda(punto):
            px, py = punto
            return (min(cols - 1, max(0, int(px / TAMANO_REFERENCIA[0] * cols))),
                    min(filas - 1, max(0, int(py / TAMANO_REFERENCIA[1] * filas))))

        def mas_cercana(punto):
            cx, cy = a_celda(punto)
            return min(color, key=lambda c: paso(c[0] - cx, c[1] - cy))

        def cabe(n, celda):
            """Los capullos son alargados: una celda les pertenece solo si está cerca de su eje."""
            ancho = ELEMENTOS[n].get("ancho")
            if not ancho:
                return True
            (bx, by), (px, py) = ELEMENTOS[n]["base"], ELEMENTOS[n]["punta"]
            cx = (celda[0] + 0.5) / cols * TAMANO_REFERENCIA[0]
            cy = (celda[1] + 0.5) / filas * TAMANO_REFERENCIA[1]
            dx, dy = px - bx, py - by
            k = max(0.0, min(1.0, ((cx - bx) * dx + (cy - by) * dy) / (dx * dx + dy * dy)))
            return math.hypot(cx - bx - k * dx, cy - by - k * dy) <= ancho

        # 2) Flores y capullos: crecen desde sus semillas por celdas con color de pétalo
        tipo = {c: tipo_de_color(*rgb) for c, rgb in color.items()}
        petalo = {c for c, k in tipo.items() if k == "petalo"}
        parte = {}                                      # celda -> índice del elemento
        cola = []
        for n, elem in enumerate(ELEMENTOS):
            for semilla in elem["semillas"]:
                c = a_celda(semilla)
                if c in petalo:
                    heapq.heappush(cola, (0.0, n, c))
        while cola:
            d, n, (x, y) = heapq.heappop(cola)
            if (x, y) in parte:
                continue
            parte[(x, y)] = n
            for dx, dy in VECINOS:
                v = (x + dx, y + dy)
                if v in petalo and v not in parte and cabe(n, v):
                    heapq.heappush(cola, (d + paso(dx, dy), n, v))
        # El crema se suma solo si está pegado a la flor (3 celdas como máximo): así entra
        # la base de cada flor, pero no el lado iluminado de los tallos
        for _ in range(3):
            nuevos = {}
            for (x, y), k in tipo.items():
                if k == "crema" and (x, y) not in parte:
                    for dx, dy in VECINOS:
                        n = parte.get((x + dx, y + dy))
                        if n is not None and cabe(n, (x, y)):
                            nuevos[(x, y)] = n
                            break
            parte.update(nuevos)
        # Rellenar huecos (pistilos, bordes verdosos) rodeados por una misma flor
        for _ in range(3):
            nuevos = {}
            for (x, y) in color:
                if (x, y) in parte:
                    continue
                cuenta = {}
                for dx, dy in VECINOS:
                    n = parte.get((x + dx, y + dy))
                    if n is not None:
                        cuenta[n] = cuenta.get(n, 0) + 1
                if cuenta:
                    n, k = max(cuenta.items(), key=lambda kv: kv[1])
                    if k >= 4 and cabe(n, (x, y)):
                        nuevos[(x, y)] = n
            parte.update(nuevos)
        # Pedacitos sueltos con color de tallo pegados a una flor (orillas de pétalos, la punta
        # o la base verdosa de un capullo) son de esa flor; si no, aparecerían antes que ella
        raiz = mas_cercana(RAIZ)
        bases = [a_celda(elem["base"]) for elem in ELEMENTOS]
        sueltos, vistos = [c for c in color if c not in parte], set()
        for inicio in sueltos:
            if inicio in vistos:
                continue
            grupo, pila = [], [inicio]
            vistos.add(inicio)
            while pila:
                x, y = pila.pop()
                grupo.append((x, y))
                for dx, dy in VECINOS:
                    v = (x + dx, y + dy)
                    if v in color and v not in parte and v not in vistos:
                        vistos.add(v)
                        pila.append(v)
            if len(grupo) >= 20 or raiz in grupo:
                continue                                 # tallo u hoja de verdad
            contactos = {}
            for x, y in grupo:
                for dx, dy in VECINOS:
                    n = parte.get((x + dx, y + dy))
                    if n is not None:
                        contactos[n] = contactos.get(n, 0) + 1
            if contactos:
                gx = sum(x for x, _ in grupo) / len(grupo)
                gy = sum(y for _, y in grupo) / len(grupo)
                lejania = {n: paso(bases[n][0] - gx, bases[n][1] - gy) for n in contactos}
                cerca = [n for n in contactos if lejania[n] < 4]      # está en la base de una flor
                n = min(cerca, key=lejania.get) if cerca else max(contactos, key=contactos.get)
                for c in grupo:
                    parte[c] = n

        # 3) Distancia a la raíz medida a lo largo de la planta. Atravesar pétalos o
        #    huecos oscuros cuesta más, así el crecimiento prefiere ir por los tallos.
        inicio = raiz
        distancia = {inicio: 0.0}
        cola = [(0.0, inicio)]
        while cola:
            d, (x, y) = heapq.heappop(cola)
            if d > distancia.get((x, y), math.inf):
                continue
            for dx, dy in VECINOS:
                v = (x + dx, y + dy)
                if not dentro(*v):
                    continue
                costo = 1 if v in color and v not in parte else (3 if v in color else 8)
                nd = d + paso(dx, dy) * costo
                if nd < distancia.get(v, math.inf):
                    distancia[v] = nd
                    heapq.heappush(cola, (nd, v))
        tallos = [c for c in color if c not in parte]
        # El crecimiento termina (en T_TALLOS) al llegar al último tallo o a la base más lejana
        bases = [mas_cercana(elem["base"]) for elem in ELEMENTOS]
        maxima = max([distancia[c] for c in tallos] + [distancia.get(b, 0) for b in bases]) or 1.0
        cuando = lambda c: distancia.get(c, maxima) / maxima * T_TALLOS  # noqa: E731

        # 4) Lista de caracteres. Tallos y hojas: (x, y, carácter, color, momento)
        self.tallos = sorted(((x, y, caracter_para(*color[(x, y)], 0.45), color_de_hoja(*color[(x, y)]),
                               cuando((x, y))) for (x, y) in tallos), key=lambda c: c[4])

        # 5) Flores y capullos: posición polar respecto a su base y calendario
        azar = random.Random(7)
        self.elementos = []
        for n, elem in enumerate(ELEMENTOS):
            celdas = [c for c, m in parte.items() if m == n]
            if not celdas:
                continue
            bx, by = self._a_unidades(elem["base"], cols, filas)
            px, py = self._a_unidades(elem["punta"], cols, filas)
            eje = math.atan2(py - by, px - bx)
            chars = []
            for (x, y) in celdas:
                ux, uy = (x + 0.5) * PROPORCION - bx, (y + 0.5) - by
                chars.append([x, y, caracter_para(*color[(x, y)], 0.6), color_de_flor(*color[(x, y)]),
                              math.hypot(ux, uy), angulo_relativo(math.atan2(uy, ux) - eje),
                              azar.random()])
            radio_max = max(c[4] for c in chars) or 1.0
            for c in chars:   # ángulo dentro del capullo: pétalos juntos, más fino en la punta
                c.append(c[5] * CAPULLO_ANCHO * (1 - 0.65 * c[4] / radio_max))
            self.elementos.append(dict(nombre=elem["nombre"], abre=elem["abre"], base=(bx, by),
                                       eje=eje, chars=chars, sale=cuando(mas_cercana(elem["base"])),
                                       adelanto=elem.get("adelanto", 0.0)))
        # Las flores se abren por turnos (en el orden en que salieron sus capullos); una flor con
        # «adelanto» se abre antes de su turno, pero nunca antes de que su capullo termine de salir
        flores = sorted((e for e in self.elementos if e["abre"]), key=lambda e: e["sale"])
        for i, e in enumerate(flores):
            turno = T_TALLOS + T_PAUSA + i * DESFASE - e["adelanto"]
            e["abre_en"] = max(turno, e["sale"] + T_CAPULLO)
        for e in self.elementos:
            e["termina"] = e["abre_en"] + T_APERTURA if e["abre"] else e["sale"] + T_CAPULLO
        self.fin = max([T_TALLOS] + [e["termina"] for e in self.elementos])
        # El mensaje empieza cuando el capullo n.º MENSAJE_AL_ABRIR (en el orden en que salen)
        # se empieza a abrir; si ese capullo no se abre, cuando termina de salir
        orden = sorted(self.elementos, key=lambda e: e["sale"])
        e = orden[min(len(orden), max(1, MENSAJE_AL_ABRIR)) - 1]
        self.inicio_mensaje = e.get("abre_en", e["sale"] + T_CAPULLO)

    @staticmethod
    def _a_unidades(punto, cols, filas):
        """Punto de la foto -> unidades de la rejilla (1 = alto de una celda)."""
        return (punto[0] / TAMANO_REFERENCIA[0] * cols * PROPORCION,
                punto[1] / TAMANO_REFERENCIA[1] * filas)

    @staticmethod
    def _quitar_motas(color, minimo=8):
        """Elimina manchitas sueltas del fondo (grupos de menos de `minimo` celdas)."""
        vistos = set()
        for inicio in list(color):
            if inicio in vistos:
                continue
            grupo, pila = [], [inicio]
            vistos.add(inicio)
            while pila:
                x, y = pila.pop()
                grupo.append((x, y))
                for dx, dy in VECINOS:
                    v = (x + dx, y + dy)
                    if v in color and v not in vistos:
                        vistos.add(v)
                        pila.append(v)
            if len(grupo) < minimo:
                for c in grupo:
                    del color[c]


# ─────────────────────────── Utilidades de imagen ────────────────────────
def elegir_fuente(alto_celda, ancho_celda):
    """Fuente monoespaciada lo más grande posible que quepa en la celda."""
    nombres = "consolas,menlo,dejavusansmono,liberationmono,couriernew,monospace"
    tamano = max(5, alto_celda)
    while True:
        fuente = pygame.font.SysFont(nombres, tamano, bold=True)
        if tamano <= 5 or fuente.size("@")[0] <= ancho_celda * TAMANO_LETRA:
            return fuente
        tamano -= 1


def desenfocar(superficie, niveles):
    """Desenfoque barato: reducir a la mitad varias veces y volver a ampliar."""
    tamanos, s = [], superficie
    for _ in range(niveles):
        tamanos.append(s.get_size())
        ancho, alto = s.get_size()
        s = pygame.transform.smoothscale(s, (max(1, ancho // 2), max(1, alto // 2)))
    for tamano in reversed(tamanos):
        s = pygame.transform.smoothscale(s, tamano)
    return s


def sumar(destino, fuente, factor):
    """destino += fuente * factor (factor puede ser mayor que 1)."""
    while factor > 0.004:
        parte = fuente
        if factor < 1:
            parte = fuente.copy()
            v = round(factor * 255)
            parte.fill((v, v, v), special_flags=pygame.BLEND_RGB_MULT)
        destino.blit(parte, (0, 0), special_flags=pygame.BLEND_RGB_ADD)
        factor -= 1


_TESELA_GRANO = []


def grano(tamano, lado=128):
    """Grano fijo casi invisible (0 a 2 niveles de brillo), repetido en mosaico. Rompe los
    escalones que se notarían en el degradado del fondo, sobre todo en pantallas oscuras."""
    if not _TESELA_GRANO:
        azar = random.Random(7)
        tesela = pygame.Surface((lado, lado))
        for y in range(lado):
            for x in range(lado):
                v = azar.randint(0, 2)
                tesela.set_at((x, y), (v, v, v))
        _TESELA_GRANO.append(tesela)
    s = pygame.Surface(tamano)
    for y in range(0, tamano[1], lado):
        for x in range(0, tamano[0], lado):
            s.blit(_TESELA_GRANO[0], (x, y))
    return s


def fondo_con_vineta(tamano):
    """Degradado radial: un poco más claro al centro y más oscuro en las orillas."""
    lado = 64
    chico = pygame.Surface((lado, lado))
    for y in range(lado):
        for x in range(lado):
            r = math.hypot(x - (lado - 1) / 2, y - (lado - 1) / 2) / (lado / 2)
            chico.set_at((x, y), mezclar(FONDO_CENTRO, FONDO_BORDE, min(1.0, r) ** 1.5))
    return pygame.transform.smoothscale(chico, tamano)


# ───────────────────────────── Mensaje final ─────────────────────────────
def buscar_playfair():
    """Ruta de Playfair Display (normal, sin cursiva) junto a este script o en la
    subcarpeta «static» del zip de Google Fonts. None si no está."""
    carpeta = os.path.dirname(os.path.abspath(__file__))
    for raiz in (carpeta, os.path.join(carpeta, "static")):
        if not os.path.isdir(raiz):
            continue
        for nombre in sorted(os.listdir(raiz)):
            n = nombre.lower()
            if (n.startswith("playfairdisplay") and n.endswith((".ttf", ".otf"))
                    and not any(otro in n for otro in ("italic", "medium", "bold", "black"))):
                return os.path.join(raiz, nombre)
    return None


def buscar_dm_serif():
    """Ruta de la fuente del nombre (FUENTE_NOMBRE) junto a este script, o None si no está."""
    carpeta = os.path.dirname(os.path.abspath(__file__))
    for ruta in (os.path.join(carpeta, FUENTE_NOMBRE), os.path.join(carpeta, "static", FUENTE_NOMBRE)):
        if os.path.isfile(ruta):
            return ruta
    return None


def fuente_titulo(tamano):
    """Playfair Display: «Feliz Cumpleaños»."""
    ruta = buscar_playfair()
    if ruta:
        return pygame.font.Font(ruta, tamano)
    return pygame.font.SysFont("playfairdisplay,georgia,timesnewroman,serif", tamano)


def fuente_nombre(tamano):
    """DM Serif Display: el nombre y el texto del botón."""
    ruta = buscar_dm_serif()
    if ruta:
        return pygame.font.Font(ruta, tamano)
    return pygame.font.SysFont("dmserifdisplay,georgia,timesnewroman,serif", tamano)


def rebote(x):
    """Llega a 1 pasándose un poquito y regresando (ease-out-back)."""
    x = min(1.0, max(0.0, x)) - 1
    return 1 + 2.2 * x ** 3 + 1.2 * x ** 2


def letras_de(fuente, texto, color):
    """Cada letra por separado, con su posición dentro del renglón (respeta el kerning)."""
    letras = []
    for i, c in enumerate(texto):
        if c != " ":
            x = fuente.size(texto[:i + 1])[0] - fuente.size(c)[0]
            letras.append((i, fuente.render(c, True, color), x))
    return letras


def borrosa(letra, margen, niveles, color):
    """Versión desenfocada de una letra, con margen para que el desenfoque no se corte."""
    ancho, alto = letra.get_size()
    base = pygame.Surface((ancho + 2 * margen, alto + 2 * margen), pygame.SRCALPHA)
    base.fill((*color, 0))              # transparente pero del mismo color: sin orillas oscuras
    base.blit(letra, (margen, margen))
    return desenfocar(base, niveles)


class Mensaje:
    """Los dos renglones del mensaje. Cada letra aparece por separado: sube desde abajo,
    pasa de borrosa a nítida y se acomoda con un pequeño rebote. El primer renglón entra
    de izquierda a derecha y el nombre se abre desde el centro hacia los lados."""

    def __init__(self, zona, inicio, alto_celda):
        # Tamaño de letra para que el bloque quepa en la zona. Se mide el contorno real
        # de las letras (no el alto de la línea), así los renglones quedan juntos.
        # Cada renglón tiene su fuente y su color: «Feliz Cumpleaños» en Playfair Display color
        # crema y el nombre en DM Serif Display color rosa.
        partes = ((MENSAJE[0], 1, fuente_titulo, COLOR_TEXTO),
                  (MENSAJE[1], TAMANO_NOMBRE, fuente_nombre, COLOR_NOMBRE))
        cajas = [crear(round(100 * k)).render(texto, True, color).get_bounding_rect()
                 for texto, k, crear, color in partes]
        ancho = max(c.width for c in cajas)
        alto = cajas[0].height * (1 + ESPACIO_RENGLONES) + cajas[1].height
        escala = min(zona.width * 0.86 / ancho, zona.height * 0.55 / alto)

        renglones = []
        for texto, k, crear, color in partes:
            fuente = crear(max(10, round(100 * k * escala)))
            renglones.append((texto, fuente, fuente.render(texto, True, color).get_bounding_rect(), color))
        hueco = round(renglones[0][2].height * ESPACIO_RENGLONES)
        total = renglones[0][2].height + hueco + renglones[1][2].height
        y = zona.top + round(zona.height * 0.42) - total // 2    # un poco arriba: debajo va el botón

        self.letras = []    # (nítida, borrosa, margen, x, y, cuándo empieza, cuánto sube)
        bloque = None
        empieza = inicio
        for n, (texto, fuente, caja, color) in enumerate(renglones):
            ox = zona.centerx - caja.width // 2 - caja.x     # origen del renglón, centrado
            oy = y - caja.y
            niveles = max(1, round(math.log2(max(2.0, caja.height * 0.15))))
            margen = 2 ** (niveles + 1)
            centro = (len(texto) - 1) / 2
            for i, letra, x in letras_de(fuente, texto, color):
                orden = i if n == 0 else abs(i - centro) * 1.4   # cascada · desde el centro
                self.letras.append((letra, borrosa(letra, margen, niveles, color), margen, ox + x, oy,
                                    empieza + orden * PASO_LETRA, caja.height * 0.45))
            rect = caja.move(ox, oy)
            bloque = rect if bloque is None else bloque.union(rect)
            empieza += (len(texto) - 1) * PASO_LETRA * 0.75 + T_LETRA * 0.5   # el nombre entra antes de que termine el 1.º
            y += caja.height + hueco
        self.bloque = bloque.copy()                                  # dónde quedó el texto
        self.fin = max(letra[5] for letra in self.letras) + T_LETRA   # cuándo termina de aparecer

        # Destellos (apagados si DESTELLOS = 0): estrellitas que titilan alrededor del texto
        bloque = bloque.inflate(bloque.height * 0.4, bloque.height * 0.3)
        area = bloque.inflate(bloque.width * 0.3, bloque.height * 0.8).clip(zona)
        fuente = elegir_fuente(max(8, round(alto_celda * 2.4)), alto_celda * 2.4 * PROPORCION) if DESTELLOS else None
        azar = random.Random(11)
        self.destellos = []
        for _ in range(DESTELLOS * 50):                 # intentos limitados por si no hay espacio
            if len(self.destellos) >= DESTELLOS or area.width <= 0 or area.height <= 0:
                break
            x, y = azar.uniform(area.left, area.right), azar.uniform(area.top, area.bottom)
            if bloque.collidepoint(x, y):
                continue
            color = azar.choice([(255, 214, 232), (255, 238, 205), (248, 160, 200)])
            glifo = fuente.render(azar.choice("*+.*+'"), True, color)
            self.destellos.append((glifo, (round(x - glifo.get_width() / 2), round(y - glifo.get_height() / 2)),
                                   azar.uniform(0, 2 * math.pi), azar.uniform(1.6, 3.4)))
        self.destellos_t = max(letra[5] for letra in self.letras) + T_LETRA * 0.5

    def dibujar_texto(self, destino, t, opacidad):
        for nitida, difusa, margen, x, y, t0, subida in self.letras:
            k = (t - t0) / T_LETRA
            if k <= 0:
                continue
            dy = round((1 - rebote(k)) * subida)                     # sube y se acomoda
            a_difusa = suave(0.0, 0.3, k) * (1 - suave(0.4, 1.0, k))  # primero borrosa...
            a_nitida = suave(0.2, 0.85, k)                            # ...luego nítida
            # set_alpha y no None al final: con None pygame dejaría de respetar la transparencia
            if a_difusa > 0.01:
                difusa.set_alpha(round(255 * opacidad * a_difusa))
                destino.blit(difusa, (x - margen, y + dy - margen))
            if a_nitida > 0.01:
                nitida.set_alpha(round(255 * opacidad * a_nitida))
                destino.blit(nitida, (x, y + dy))

    def dibujar_destellos(self, destino, t):
        aparece = suave(self.destellos_t, self.destellos_t + 1.5, t)
        if aparece > 0:
            for glifo, pos, fase, periodo in self.destellos:
                brillo = max(0.0, math.sin(2 * math.pi * t / periodo + fase)) ** 2
                if brillo > 0.02:
                    glifo.set_alpha(round(255 * brillo * aparece))
                    destino.blit(glifo, pos)


# ──────────────────────────── Botón y sorpresa ───────────────────────────
def junto_al_script(nombre):
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), nombre)


def buscar_cancion():
    """La canción indicada en CANCION o, si no está, el primer audio de la carpeta."""
    ruta = junto_al_script(CANCION)
    if os.path.isfile(ruta):
        return ruta
    carpeta = os.path.dirname(ruta)
    for nombre in sorted(os.listdir(carpeta)):
        if nombre.lower().endswith((".wav", ".ogg", ".mp3", ".flac")):
            return os.path.join(carpeta, nombre)
    return None


def capsula(tamano, color, alfa=255):
    """Cápsula (rectángulo con las puntas redondas) de un color, sobre un fondo transparente
    del mismo color: así, al reducirla, sus orillas no se oscurecen."""
    s = pygame.Surface(tamano, pygame.SRCALPHA)
    s.fill((*color, 0))
    pygame.draw.rect(s, (*color, alfa), s.get_rect(), border_radius=tamano[1] // 2)
    return s


def degradado_vertical(tamano, color, arriba, abajo):
    """Un solo color cuya opacidad (0-255) pasa de `arriba` a `abajo`."""
    ancho, alto = tamano
    s = pygame.Surface(tamano, pygame.SRCALPHA)
    for y in range(alto):
        a = arriba + (abajo - arriba) * y / max(1, alto - 1)
        s.fill((*color, round(min(255.0, max(0.0, a)))), (0, y, ancho, 1))
    return s


class Boton:
    """Botón de vidrio esmerilado (glassmorphism) en forma de cápsula. Lo que queda detrás se
    ve desenfocado; encima lleva un velo lechoso, una orilla de luz más clara arriba y el texto.
    Aparece con un rebote cuando terminan de salir las letras."""

    def __init__(self, centro, alto, aparece):
        self.centro, self.aparece, self._guardadas = centro, aparece, {}
        e = 3                                         # se dibuja al triple y se reduce: orillas suaves
        # El texto mide el 40 % del alto del botón; el ancho se ajusta al texto
        caja = fuente_nombre(100).render(TEXTO_BOTON, True, COLOR_TEXTO).get_bounding_rect()
        fuente = fuente_nombre(max(6, round(100 * 0.40 * alto * e / max(1, caja.height))))
        texto = fuente.render(TEXTO_BOTON, True, COLOR_TEXTO)
        caja = texto.get_bounding_rect()
        ancho = max(round(alto * 2.6), round(caja.width / e + alto * 1.4))
        self.tamano = (ancho, alto)
        W, H = ancho * e, alto * e

        self.forma = capsula((W, H), (255, 255, 255))   # máscara: blanca dentro, transparente fuera
        claro = mezclar(COLOR_BOTON, (255, 255, 255), 0.6)
        orilla = pygame.Surface((W, H), pygame.SRCALPHA)  # más brillante arriba: la luz viene de arriba
        orilla.fill((*claro, 0))
        pygame.draw.rect(orilla, (*claro, 255), orilla.get_rect(), max(2, round(H * 0.03)), border_radius=H // 2)
        orilla.blit(degradado_vertical((W, H), (255, 255, 255), 230, 60), (0, 0),
                    special_flags=pygame.BLEND_RGBA_MULT)
        texto.set_alpha(245)
        opaco = 255 * OPACIDAD_BOTON
        self.capas = {}
        for encima, mas in ((False, 1.0), (True, 1.45)):  # con el ratón encima, el vidrio se aclara
            capa = degradado_vertical((W, H), COLOR_BOTON, opaco * 1.5 * mas, opaco * 0.5 * mas)
            capa.blit(self.forma, (0, 0), special_flags=pygame.BLEND_RGBA_MULT)
            capa.blit(orilla, (0, 0))
            capa.blit(texto, ((W - caja.width) // 2 - caja.x, (H - caja.height) // 2 - caja.y))
            self.capas[encima] = capa
        self.niveles_vidrio = max(1, round(math.log2(max(2, alto * 0.22))))   # qué tan esmerilado

    def toca(self, punto, t):
        """¿El punto cae dentro de la cápsula (con un poco de holgura)?"""
        if t < self.aparece:
            return False
        ancho, alto = self.tamano
        dx = max(0.0, abs(punto[0] - self.centro[0]) - (ancho - alto) / 2)
        dy = punto[1] - self.centro[1]
        return dx * dx + dy * dy <= (alto * 0.6) ** 2

    def _piezas(self, escala, encima):
        """(máscara, capa) al tamaño actual. Se guardan para no reducirlas en cada cuadro."""
        tamano = (max(2, round(self.tamano[0] * escala)), max(2, round(self.tamano[1] * escala)))
        clave = (tamano, encima)
        if clave not in self._guardadas:
            if len(self._guardadas) > 16:
                self._guardadas.clear()
            self._guardadas[clave] = (pygame.transform.smoothscale(self.forma, tamano),
                                      pygame.transform.smoothscale(self.capas[encima], tamano))
        return self._guardadas[clave]

    def dibujar(self, pantalla, t, encima):
        k = (t - self.aparece) / 0.6
        if k <= 0:
            return
        escala = rebote(k) * (1.05 if encima else 1.0)
        if escala < 0.06:
            return
        alfa = round(255 * suave(0, 0.4, k))
        mascara, capa = self._piezas(escala, encima)
        rect = mascara.get_rect(center=self.centro)
        # Vidrio: lo que hay detrás, desenfocado y recortado con la forma del botón
        alrededor = rect.inflate(rect.height, rect.height).clip(pantalla.get_rect())
        if alrededor.width > 1 and alrededor.height > 1:
            detras = desenfocar(pantalla.subsurface(alrededor).copy(), self.niveles_vidrio).convert_alpha()
            vidrio = pygame.Surface(rect.size, pygame.SRCALPHA)
            vidrio.blit(detras, (alrededor.x - rect.x, alrededor.y - rect.y))
            vidrio.blit(mascara, (0, 0), special_flags=pygame.BLEND_RGBA_MULT)
            vidrio.set_alpha(alfa)
            pantalla.blit(vidrio, rect)
        capa.set_alpha(alfa)
        pantalla.blit(capa, rect)


class Sorpresa:
    """El gatito que sale del centro y va creciendo mientras suena la canción."""

    def __init__(self, ruta_imagen, ruta_cancion):
        self.imagen = self.sonido = self.base = self.ultimo = None
        try:
            self.imagen = pygame.image.load(ruta_imagen).convert_alpha()
        except (OSError, pygame.error) as error:
            print(f"Aviso: no pude abrir la imagen «{ruta_imagen}» ({error}); no habrá botón sorpresa.")
        if ruta_cancion and pygame.mixer.get_init():
            try:
                self.sonido = pygame.mixer.Sound(ruta_cancion)
            except pygame.error as error:
                print(f"Aviso: no pude abrir la canción «{ruta_cancion}» ({error}).")
        elif not ruta_cancion:
            print(f"Aviso: no encontré la canción «{CANCION}» junto al script.")
        self.duracion = self.sonido.get_length() if self.sonido else 8.0
        self.reiniciar()

    @property
    def disponible(self):
        return self.imagen is not None

    @property
    def activa(self):
        return self.abierta is not None

    def reiniciar(self):
        self.abierta = self.cerrada = None          # momentos en que se abrió y se cerró
        if self.sonido:
            self.sonido.stop()

    def abrir(self, t):
        self.abierta, self.cerrada = t, None
        if self.sonido:
            self.sonido.stop()
            self.sonido.play()

    def cerrar(self, t):
        if self.abierta is not None and self.cerrada is None:
            self.cerrada, self.tamano_al_cerrar = t, self._tamano(t)
            if self.sonido:
                self.sonido.fadeout(500)

    def _tamano(self, t):
        """Tamaño del gatito (1 = tamaño final) mientras está abierto."""
        x = t - self.abierta
        if x < 0.8:                                  # sale del centro con un rebote...
            return 0.55 * rebote(x / 0.8)
        if x < self.duracion:                        # ...y sigue creciendo mientras dura la canción
            return 0.55 + 0.45 * suave(0.8, self.duracion, x)
        return 1 + 0.015 * math.sin(2 * math.pi * (x - self.duracion) / 2.6)   # al final, respira

    def estado(self, t):
        """(tamaño del gatito, cuánto oscurecer la tarjeta) en el instante t."""
        if self.abierta is None:
            return 0.0, 0.0
        if self.cerrada is None:
            return self._tamano(t), OSCURECER * suave(0, 0.45, t - self.abierta)
        k = suave(0, 0.5, t - self.cerrada)
        if k >= 1:                                   # terminó de cerrarse
            self.abierta = self.cerrada = None
            return 0.0, 0.0
        oscuro = OSCURECER * suave(0, 0.45, self.cerrada - self.abierta) * (1 - k)
        return self.tamano_al_cerrar * (1 - k), oscuro

    def dibujar(self, pantalla, t, tamano):
        if tamano <= 0.003:
            return
        ancho, alto = pantalla.get_size()
        if self.base is None or self.base[0] != (ancho, alto):   # tamaño final para esta ventana
            iw, ih = self.imagen.get_size()
            escala = min(ancho * TAMANO_GATITO / iw, alto * 0.62 / ih)
            self.base = ((ancho, alto), pygame.transform.smoothscale(
                self.imagen, (max(1, round(iw * escala)), max(1, round(ih * escala)))))
        base = self.base[1]
        lado = (max(1, round(base.get_width() * tamano)), max(1, round(base.get_height() * tamano)))
        # Reducir la foto cuesta; mientras crece despacio, se reutiliza si cambió menos de 2 px
        previo = self.ultimo
        if previo and previo[2] is base and max(abs(lado[0] - previo[0][0]), abs(lado[1] - previo[0][1])) < 2:
            gatito = previo[1]
        else:
            gatito = base if lado == base.get_size() else pygame.transform.smoothscale(base, lado)
            self.ultimo = (lado, gatito, base)
        if self.cerrada is None:                     # sale girando un poquito y se endereza
            giro = -12 * (1 - salida_suave((t - self.abierta) / 1.1))
            if abs(giro) > 0.05:
                gatito = pygame.transform.rotozoom(gatito, giro, 1)
        pantalla.blit(gatito, gatito.get_rect(center=(ancho // 2, alto // 2)))


# ─────────────────────────────── Escena ──────────────────────────────────
class Escena:
    """Lo que depende del tamaño de la ventana: letras, capas y posiciones."""

    def __init__(self, planta, tamano_ventana):
        ancho, alto = tamano_ventana
        self.planta = planta
        cols, filas = planta.cols, planta.filas
        unidades = cols * PROPORCION                 # ancho del arte, en altos de celda
        self.horizontal = ancho >= alto * 1.15       # mensaje a la derecha (o abajo)
        if self.horizontal:
            ch = min(alto / (filas + 4), ancho * 0.5 / (unidades + 4))
        else:
            ch = min(alto * 0.78 / (filas + 2), ancho / (unidades + 4))
        self.ch = ch = max(4, int(ch))
        self.cw = cw = ch * PROPORCION
        b = self.margen = 2 * ch                     # holgura alrededor del ramo para el balanceo
        tam = (round(cols * cw) + 2 * b, filas * ch + 2 * b)
        fuente = elegir_fuente(ch, cw)

        # Dónde va el ramo mientras crece (centrado) y al final, y la zona libre para el mensaje
        self.centrado = ((ancho - tam[0]) // 2, (alto - tam[1]) // 2)
        if self.horizontal:            # pantalla ancha: el ramo se hace a la izquierda
            self.final = (max(0, round(ancho * 0.29 - tam[0] / 2)), self.centrado[1])
            izquierda = self.final[0] + tam[0] - b
            zona = pygame.Rect(izquierda, 0, ancho - izquierda, alto)
        elif MENSAJE_ARRIBA:           # el ramo crece desde abajo y el mensaje va arriba
            self.centrado = self.final = (self.centrado[0], alto - round(alto * 0.005) - tam[1] + b)
            zona = pygame.Rect(0, 0, ancho, self.final[1] + b)
        else:                          # el ramo crece desde abajo y arriba el mensaje va abajo
            self.final = (self.centrado[0], round(alto * 0.02) - b)
            arriba = self.final[1] + tam[1] - b
            zona = pygame.Rect(0, arriba, ancho, alto - arriba)
        # El mensaje empieza cuando se abre el capullo elegido (MENSAJE_AL_ABRIR); si el ramo tiene
        # que hacerle lugar, se desliza mientras sigue floreciendo y el texto sale a medio camino.
        self.desliza_desde = planta.inicio_mensaje - (0.6 * T_DESLIZAR if self.final != self.centrado else 0)
        self.mensaje = Mensaje(zona, planta.inicio_mensaje, ch)

        # Botón de la sorpresa: centrado debajo del mensaje; aparece cuando ya están las flores y las letras
        alto_boton = max(22, round(min(ancho, alto) * TAMANO_BOTON))
        abajo = self.mensaje.bloque.bottom
        y = min(abajo + max(alto_boton, min((zona.bottom - abajo) * 0.5, alto_boton * 1.8)), alto - alto_boton * 0.8)
        self.boton = Boton((zona.centerx, round(y)), alto_boton, max(planta.fin, self.mensaje.fin) + 0.4)
        self.velo = pygame.Surface(tamano_ventana)      # negro: oscurece la tarjeta detrás del gatito

        def glifo(c, color):
            s = fuente.render(c, True, color)
            return s, s.get_width() / 2, s.get_height() / 2

        def en_rejilla(x, y, mx, my):
            return (round(b + (x + 0.5) * cw - mx), round(b + (y + 0.5) * ch - my))

        # Tallos y hojas: (superficie, posición, momento, color, carácter)
        self.tallos = []
        for x, y, c, color, momento in planta.tallos:
            s, mx, my = glifo(c, color)
            self.tallos.append((s, en_rejilla(x, y, mx, my), momento, color, c))
        # Flores y capullos
        self.elementos = []
        for e in planta.elementos:
            chars = []
            for x, y, c, color, r, fi, azar, fi_capullo in e["chars"]:
                s, mx, my = glifo(c, color)
                chars.append((s, mx, my, r, fi, fi_capullo, azar, en_rejilla(x, y, mx, my)))
            self.elementos.append((e, chars))
        self.fuente = fuente

        self.lienzo = pygame.Surface(tamano_ventana)   # todo lo que brilla, en cada fotograma
        self.fija = pygame.Surface(tam)                # el ramo con lo que ya terminó de crecer
        self.chico = (max(1, ancho // 4), max(1, alto // 4))
        self.luz = pygame.Surface(self.chico)
        self.luz_grande = pygame.Surface(tamano_ventana)   # fondo + resplandor, a tamaño completo
        self.gris = pygame.Surface(self.chico)
        self.fondo_chico = fondo_con_vineta(self.chico)    # el fondo es suave: basta 1/4 de resolución
        self.fondo = pygame.transform.smoothscale(self.fondo_chico, tamano_ventana)
        self.grano = grano(tamano_ventana)
        # Única parte de la ventana donde puede haber caracteres: el ramo (en todo su camino si
        # se desliza) con holgura, y el mensaje si tiene brillo o destellos
        self.zona_viva = pygame.Rect(self.centrado, tam).union(pygame.Rect(self.final, tam)).inflate(4 * ch, 4 * ch)
        if RESPLANDOR_TEXTO > 0 or DESTELLOS:
            self.zona_viva.union_ip(zona)
        self.zona_viva = self.zona_viva.clip(pygame.Rect((0, 0), tamano_ventana))
        self.cuadro = 0
        self.franjas = [(f, pygame.Rect(0, b + f * ch, tam[0], ch)) for f in range(filas)]
        self.listos = 0              # cuántos caracteres de tallo ya están en la capa fija
        self.terminados = set()      # flores y capullos ya fijos
        self.brillantes = {}         # versión clara de las puntas que van creciendo

    # ── Crecimiento ──
    def _fijar_hasta(self, t):
        """Pasa a la capa fija los tallos que ya salieron y las flores ya abiertas."""
        while self.listos < len(self.tallos) and self.tallos[self.listos][2] <= t:
            s, pos = self.tallos[self.listos][:2]
            self.fija.blit(s, pos)
            self.listos += 1
        for n, (e, chars) in enumerate(self.elementos):
            if n not in self.terminados and t >= e["termina"]:
                self.fija.blits([(c[0], c[7]) for c in chars], doreturn=False)
                self.terminados.add(n)

    def _puntas(self, t, ox, oy, ventana=0.35):
        """Los caracteres de tallo más recientes se dibujan más claros: la punta que crece."""
        lista = []
        i = self.listos - 1
        while i >= 0 and self.tallos[i][2] > t - ventana:
            s, pos, momento, color, c = self.tallos[i]
            if i not in self.brillantes:
                self.brillantes[i] = self.fuente.render(c, True, mezclar(color, (255, 255, 230), 0.65))
            lista.append((self.brillantes[i], (pos[0] + ox, pos[1] + oy)))
            i -= 1
        return lista

    def _flor(self, e, chars, t, ox, oy):
        """Dibuja una flor o capullo que todavía está creciendo o abriéndose."""
        if t < e["sale"]:
            return []
        crece = salida_suave((t - e["sale"]) / T_CAPULLO)
        if e["abre"]:
            abre = suave(e["abre_en"], e["abre_en"] + T_APERTURA, t)
            largo = crece * (CAPULLO_LARGO + (1 - CAPULLO_LARGO) * abre)
            ancho = CAPULLO_ANCHO * 0.7 + (1 - CAPULLO_ANCHO * 0.7) * abre
        else:
            abre, largo, ancho = 1.0, crece, 1.0
        visibles = min(1.0, 2.6 * ancho * largo * largo)   # casi la misma densidad aunque esté cerrada
        bx, by = e["base"]
        ch, b = self.ch, self.margen
        cx, cy = ox + b + bx * ch, oy + b + by * ch
        eje = e["eje"]
        lista = []
        for s, mx, my, r, fi, fi_capullo, azar, _ in chars:
            if azar > visibles:
                continue
            ang = eje + fi_capullo + (fi - fi_capullo) * abre
            rr = r * largo * ch
            lista.append((s, (round(cx + rr * math.cos(ang) - mx), round(cy + rr * math.sin(ang) - my))))
        return lista

    # ── Movimiento final ──
    def _desplazamiento(self, fila, t, amplitud):
        altura = min(1.0, max(0.0, 1 - fila / max(1, self.planta.filas - 1)))  # 1 arriba, 0 abajo
        fase = 2 * math.pi * t / PERIODO_BALANCEO
        onda = math.sin(fase - 0.8 * altura) + 0.3 * math.sin(2.7 * fase - 1.6 * altura + 1.3)
        return round(amplitud * BALANCEO * self.cw * altura ** RIGIDEZ * onda / 1.3)

    def dibujar(self, pantalla, t, oscuro=0.0, boton=False, encima=False):
        """oscuro: cuánto oscurecer la tarjeta (sorpresa abierta) · boton: mostrar el botón ·
        encima: el ratón está sobre el botón."""
        fin = self.planta.fin
        # Si el ramo tiene que hacerle lugar al mensaje, se desliza (sin dejar de crecer ni de mecerse)
        lado = suave(self.desliza_desde, self.desliza_desde + T_DESLIZAR, t)
        ox = round(self.centrado[0] + (self.final[0] - self.centrado[0]) * lado)
        oy = round(self.centrado[1] + (self.final[1] - self.centrado[1]) * lado)
        self._fijar_hasta(t)
        self.lienzo.fill((0, 0, 0))
        if t < fin:                    # creciendo y floreciendo
            self.lienzo.blit(self.fija, (ox, oy))
            lista = self._puntas(t, ox, oy)
            for n, (e, chars) in enumerate(self.elementos):
                if n not in self.terminados:
                    lista += self._flor(e, chars, t, ox, oy)
            self.lienzo.blits(lista, doreturn=False)
            intensidad = RESPLANDOR_MIN
        else:                          # ya floreció: se mece y el resplandor respira
            amplitud = suave(fin, fin + 2.5, t)
            for f, area in self.franjas:
                self.lienzo.blit(self.fija, (ox + self._desplazamiento(f, t - fin, amplitud), oy + area.y), area)
            respiro = 0.5 - 0.5 * math.cos(2 * math.pi * (t - fin) / PERIODO_RESPLANDOR)
            intensidad = RESPLANDOR_MIN + (RESPLANDOR_MAX - RESPLANDOR_MIN) * respiro
        if RESPLANDOR_TEXTO > 0:                              # versión tenue del texto: solo da el brillo
            self.mensaje.dibujar_texto(self.lienzo, t, RESPLANDOR_TEXTO)
        self.mensaje.dibujar_destellos(self.lienzo, t)

        # Resplandor: todo lo dibujado, reducido a 1/4 y desenfocado, más el fondo.
        # Cambia despacio, así que basta recalcularlo un cuadro sí y otro no.
        self.cuadro += 1
        if self.cuadro % 2 == 1:
            chico = pygame.transform.smoothscale(self.lienzo, self.chico)
            self.luz.fill((0, 0, 0))
            sumar(self.luz, desenfocar(chico, 1), 0.9)
            sumar(self.luz, desenfocar(chico, 4), 1.6)
            v = round(255 * intensidad)
            self.gris.fill((v, v, v))       # multiplicar por gris = atenuar
            self.luz.blit(self.gris, (0, 0), special_flags=pygame.BLEND_RGB_MULT)
            self.luz.blit(self.fondo_chico, (0, 0), special_flags=pygame.BLEND_RGB_ADD)
            pygame.transform.smoothscale(self.luz, self.luz_grande.get_size(), self.luz_grande)
            self.luz_grande.blit(self.grano, (0, 0), special_flags=pygame.BLEND_RGB_ADD)

        # Imagen final = fondo + resplandor + lo que cada carácter sobresale del fondo. Es igual a
        # resplandor + (el fondo o el carácter, el más claro): el gris carbón no se suma a los
        # caracteres, así las flores no se deslavan y conservan sus colores.
        z = self.zona_viva
        self.lienzo.blit(self.fondo, z, z, special_flags=pygame.BLEND_RGB_SUB)
        if self.luz_grande.get_size() != pantalla.get_size():
            pantalla.fill(FONDO_BORDE)                # mientras se ajusta la ventana
        pantalla.blit(self.luz_grande, (0, 0))
        pantalla.blit(self.lienzo, z, z, special_flags=pygame.BLEND_RGB_ADD)
        if oscuro > 0:                                # las flores se oscurecen, el texto no
            self.velo.set_alpha(round(255 * oscuro))
            pantalla.blit(self.velo, (0, 0))
        self.mensaje.dibujar_texto(pantalla, t, OPACIDAD_TEXTO)   # el texto nítido, encima de todo
        if boton:
            self.boton.dibujar(pantalla, t, encima)


# ─────────────────────────────── Programa ────────────────────────────────
def buscar_foto():
    if len(sys.argv) > 1:
        return sys.argv[1]
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), FOTO)


def main():
    ruta = buscar_foto()
    try:
        foto = cargar_foto(ruta)
    except (OSError, pygame.error) as error:
        sys.exit(f"No pude abrir la foto «{ruta}»: {error}\n"
                 f"Guarda la foto como «{FOTO}» junto a este archivo, o pasa su ruta:\n"
                 f"    python {os.path.basename(__file__)} ruta/de/la/foto.png")
    planta = Planta(foto)

    pygame.display.init()
    pygame.font.init()
    try:
        pygame.mixer.init()
    except pygame.error as error:
        print(f"Aviso: no se pudo activar el sonido ({error}); el gatito saldrá sin música.")
    pygame.display.set_caption(TITULO)
    if not buscar_playfair():
        print("Aviso: no encontré Playfair Display (PlayfairDisplay[wght].ttf) junto al script; "
              "«Feliz Cumpleaños» usará una fuente con serifas del sistema.")
    if not buscar_dm_serif():
        print(f"Aviso: no encontré {FUENTE_NOMBRE} junto al script; "
              "el nombre usará una fuente con serifas del sistema.")
    alto_monitor = pygame.display.Info().current_h
    if alto_monitor <= 0:
        alto_monitor = 900
    # Ventana vertical, igual a la primera versión (550 × 910 en un monitor de 1080 px)
    unidad = max(4, int(alto_monitor * 0.85 / 91))
    tamano_ventana = (55 * unidad, 91 * unidad)
    pantalla = pygame.display.set_mode(tamano_ventana, pygame.RESIZABLE)
    sorpresa = Sorpresa(junto_al_script(IMAGEN_SORPRESA), buscar_cancion())
    escena = Escena(planta, pantalla.get_size())

    def presionar():
        """Botón o ENTER: abre la sorpresa; si ya está abierta, la cierra."""
        if sorpresa.activa:
            sorpresa.cerrar(t)
        elif sorpresa.disponible and t >= escena.boton.aparece:
            sorpresa.abrir(t)

    reloj = pygame.time.Clock()
    t, pausa, completa, reajustar = 0.0, False, False, None
    mano, raton_visible, ultimo_movimiento = False, True, pygame.time.get_ticks()
    while True:
        dt = reloj.tick(FPS) / 1000
        for evento in pygame.event.get():
            if evento.type == pygame.QUIT:
                return
            if evento.type == pygame.KEYDOWN:
                if evento.key in (pygame.K_ESCAPE, pygame.K_q):
                    return
                if evento.key == pygame.K_SPACE:
                    pausa = not pausa
                    if pygame.mixer.get_init():           # la canción también se pausa
                        (pygame.mixer.pause if pausa else pygame.mixer.unpause)()
                if evento.key == pygame.K_r:          # repetir desde el principio
                    t = 0.0
                    sorpresa.reiniciar()
                    escena = Escena(planta, pantalla.get_size())
                if evento.key in (pygame.K_RETURN, pygame.K_KP_ENTER):
                    presionar()
                if evento.key in (pygame.K_f, pygame.K_F11):
                    completa = not completa
                    if completa:
                        pantalla = pygame.display.set_mode((0, 0), pygame.FULLSCREEN)
                    else:
                        pantalla = pygame.display.set_mode(tamano_ventana, pygame.RESIZABLE)
                    escena = Escena(planta, pantalla.get_size())
            if evento.type == pygame.MOUSEBUTTONDOWN and evento.button == 1:
                # con la sorpresa abierta, un clic en cualquier lado la cierra
                if sorpresa.activa or (sorpresa.disponible and escena.boton.toca(evento.pos, t)):
                    presionar()
            if evento.type == pygame.MOUSEMOTION:
                ultimo_movimiento = pygame.time.get_ticks()
            if evento.type == pygame.VIDEORESIZE and not completa:
                reajustar = pygame.time.get_ticks() + 150   # espera a que termine de arrastrar

        if reajustar and pygame.time.get_ticks() >= reajustar:
            pantalla = pygame.display.get_surface()
            escena = Escena(planta, pantalla.get_size())
            reajustar = None

        # Ratón: manita sobre el botón; se esconde si no se mueve (mejor para grabar la pantalla)
        boton = sorpresa.disponible and not sorpresa.activa
        encima = boton and escena.boton.toca(pygame.mouse.get_pos(), t)
        if encima != mano:
            mano = encima
            try:
                pygame.mouse.set_cursor(pygame.SYSTEM_CURSOR_HAND if mano else pygame.SYSTEM_CURSOR_ARROW)
            except (pygame.error, AttributeError):
                pass
        visible = pygame.time.get_ticks() - ultimo_movimiento < 2500
        if visible != raton_visible:
            raton_visible = visible
            pygame.mouse.set_visible(visible)

        if not pausa:
            t += min(dt, 0.1)
        tamano, oscuro = sorpresa.estado(t)
        escena.dibujar(pantalla, t, oscuro, boton, encima)
        sorpresa.dibujar(pantalla, t, tamano)
        pygame.display.flip()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    finally:
        pygame.quit()
