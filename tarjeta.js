/*
 * Tarjeta de cumpleaños (versión web de lirios_ascii.py)
 *
 * Lirios en arte ASCII que crecen y florecen sobre un fondo negro carbón; luego aparece
 * «Feliz Cumpleaños» y el nombre, y al final un botón de vidrio «Presiona aquí» que saca al
 * gatito mientras suena la canción. Un toque más lo cierra. El botón redondo de al lado
 * cambia de gatito (muestra en miniatura el que va a salir).
 *
 * Archivos que usa (junto a index.html):
 *   planta.js                       el análisis de la foto (lo genera exportar_web.py)
 *   PlayfairDisplay[wght].ttf       fuente de «Feliz Cumpleaños»
 *   DMSerifDisplay-Regular.ttf      fuente del nombre y del botón
 *   gatito.png, gatito_gordito.png  los gatitos de la sorpresa
 *   happy_birthday_trompetas.wav    la canción
 *   lluvia/01.png … 14.png          los dibujos que llueven al final
 *
 * Teclas: ENTER sorpresa · R repetir · ESPACIO pausa · F pantalla completa
 * Para probar: index.html?t=12 empieza en el segundo 12; index.html?t=12&pausa se queda quieta ahí.
 *
 * Funciona igual que el programa de Python: todo se calcula en píxeles reales de la
 * pantalla, el resplandor es la imagen reducida y desenfocada, y la imagen final es
 * resplandor + (el fondo o el carácter, el más claro).
 */
(() => {
'use strict';

// ──────────────────────────────── Ajustes ────────────────────────────────
// Tiempos de la animación, en segundos
const T_TALLOS = 3.4;            // tallos y hojas completos
const T_CAPULLO = 1.0;           // lo que tarda cada capullo en salir
const T_PAUSA = 0.3;             // espera entre los tallos completos y la primera flor
const T_APERTURA = 2.4;          // lo que tarda cada flor en abrirse
const DESFASE = 0.7;             // separación entre una flor y la siguiente

// Forma del capullo antes de abrirse
const CAPULLO_LARGO = 0.8;       // largo del capullo comparado con la flor abierta
const CAPULLO_ANCHO = 0.28;      // qué tan juntos están los pétalos (1 = abiertos)

// Apariencia
const TAMANO_LETRA = 1.25;       // tamaño de las letras respecto a su celda
const FONDO_CENTRO = [40, 39, 42];   // negro carbón, un poco más claro al centro...
const FONDO_BORDE = [21, 21, 23];    // ...y más oscuro en las orillas
const LETRA_ASCII = 'Consolas, Menlo, "DejaVu Sans Mono", "Liberation Mono", "Courier New", monospace';

// Al terminar de florecer
const BALANCEO = 2.2;            // cuánto se mece la punta (en anchos de carácter)
const PERIODO_BALANCEO = 6.5;
const RIGIDEZ = 1.6;             // mayor que 1: la parte baja se mueve todavía menos
const RESPLANDOR_MIN = 0.45;     // intensidad del resplandor (0 = apagado, 1 = completo)
const RESPLANDOR_MAX = 0.80;
const PERIODO_RESPLANDOR = 4.5;

// Mensaje final: el 1.er renglón en Playfair Display y el nombre en DM Serif Display
const MENSAJE = ['Feliz Cumpleaños', 'Chaparita'];
const MENSAJE_ARRIBA = true;     // true: mensaje arriba y ramo abajo · false: ramo arriba y mensaje abajo
const COLOR_TEXTO = [250, 240, 220];   // crema: «Feliz Cumpleaños» (y el texto del botón)
const COLOR_NOMBRE = [244, 130, 168];  // rosa como el de los lirios: el nombre
const OPACIDAD_TEXTO = 0.85;     // 1 = totalmente opaco; menos = se transparenta un poco
const TAMANO_NOMBRE = 1.3;       // el segundo renglón, respecto al primero
const ESPACIO_RENGLONES = 0.22;  // separación entre renglones (respecto al alto de las letras)
const RESPLANDOR_TEXTO = 0.0;    // brillo alrededor de las letras (0 = sin brillo; prueba 0.5)
const DESTELLOS = 0;             // estrellitas alrededor del mensaje (0 = ninguna; prueba 22)
const MENSAJE_AL_ABRIR = 4;      // el mensaje empieza cuando el 4.º capullo (en el orden en que salen) se abre
const T_DESLIZAR = 1.8;          // lo que tarda el ramo en hacer lugar (en pantalla horizontal)
const T_LETRA = 0.9;             // lo que tarda cada letra en aparecer y acomodarse
const PASO_LETRA = 0.07;         // tiempo entre una letra y la siguiente
const FUENTE_TITULO = '"Playfair Display", Georgia, "Times New Roman", serif';
const FUENTE_NOMBRE = '"DM Serif Display", Georgia, "Times New Roman", serif';
const ARCHIVOS_FUENTES = [       // [familia, archivo, descriptores]
  ['Playfair Display', 'PlayfairDisplay%5Bwght%5D.ttf', { weight: '400 900' }],
  ['DM Serif Display', 'DMSerifDisplay-Regular.ttf', {}],
];

// Sorpresa: botón de vidrio debajo del mensaje; al presionarlo sale el gatito y suena la canción
// El botón redondo de al lado cambia entre estos gatitos (sale el primero si no se cambia).
// Con uno solo en la lista, el botón redondo no aparece.
const GATITOS = [                // [archivo, nombre]
  ['gatito.png', 'Gatito'],
  ['gatito_gordito.png', 'Gatito gordito'],
];
const VOLUMEN_CAMBIO = 0.2;      // el «plip» al cambiar de gatito (0 = sin sonido)
const TEXTO_BOTON = 'Presiona aquí';
const TAMANO_BOTON = 0.08;       // alto del botón respecto al lado menor de la ventana
const TAMANO_CAMBIO = 1.2;       // diámetro del botón redondo respecto al alto de «Presiona aquí»
const CAMBIO_MINIMO = 72;        // ...pero nunca menos de esto (en px de pantalla): en el celular se ve grande
const TAMANO_GATITO = 0.88;      // ancho máximo del gatito respecto al de la ventana
const OSCURECER = 0.0;           // cuánto se oscurece la tarjeta detrás del gatito (0 = nada)
// (el color y la opacidad del vidrio del botón están en el <style> de index.html)

// Lluvia de gatitos: cuando termina la canción caen los dibujos de la carpeta lluvia/
// Para quitarla basta con poner LLUVIA_ACTIVA = false
const LLUVIA_ACTIVA = true;
const LLUVIA_AL_ABRIR = false;   // false: empieza cuando termina la canción · true: en cuanto sale el gatito
const LLUVIA_IMAGENES = Array.from({ length: 14 }, (_, i) => `lluvia/${String(i + 1).padStart(2, '0')}.png`);
const LLUVIA_REPETICIONES = 3;   // cuántas veces cae cada dibujo
const LLUVIA_DURACION = 10;      // segundos durante los que van saliendo (con 14 dibujos, igual de tupida que antes)
const LLUVIA_CAIDA = [2.8, 4.4]; // segundos que tarda cada uno en cruzar la pantalla (más = más lento)
const TAMANO_LLUVIA = 0.17;      // tamaño de cada dibujo respecto al lado menor de la ventana

// Rendimiento
const MAX_DPR = 2;               // resolución máxima (2 = retina); más alto se ve igual y pesa más
const DISENO_CELDA = 7;          // alto de celda de la ventana original (550 × 910): el resplandor
                                 // se escala para verse igual de amplio en cualquier pantalla


// ─────────────────────────── Utilidades generales ────────────────────────
const sujetar = (x, a, b) => Math.min(b, Math.max(a, x));

/** Pasa de 0 a 1 suavemente cuando x va de a hasta b (smoothstep). */
function suave(a, b, x) {
  const t = sujetar((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Arranca rápido y frena al final (ease-out). */
function salidaSuave(x) {
  x = sujetar(x, 0, 1);
  return 1 - (1 - x) ** 3;
}

/** Llega a 1 pasándose un poquito y regresando (ease-out-back). */
function rebote(x) {
  x = sujetar(x, 0, 1) - 1;
  return 1 + 2.2 * x ** 3 + 1.2 * x ** 2;
}

const mezclar = (c1, c2, t) => c1.map((a, i) => Math.round(a + (c2[i] - a) * t));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

/** Números al azar repetibles (siempre la misma secuencia para la misma semilla). */
function azarCon(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rectángulos {x, y, w, h}, como los de pygame
const rect = (x, y, w, h) => ({ x, y, w, h });
function union(a, b) {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return rect(x, y, Math.max(a.x + a.w, b.x + b.w) - x, Math.max(a.y + a.h, b.y + b.h) - y);
}
const inflar = (r, dx, dy) => rect(r.x - dx / 2, r.y - dy / 2, r.w + dx, r.h + dy);
function recortar(r, limite) {
  const x = Math.max(r.x, limite.x), y = Math.max(r.y, limite.y);
  return rect(x, y, Math.max(0, Math.min(r.x + r.w, limite.x + limite.w) - x),
              Math.max(0, Math.min(r.y + r.h, limite.y + limite.h) - y));
}
const enteros = (r) => {
  const x = Math.floor(r.x), y = Math.floor(r.y);
  return rect(x, y, Math.ceil(r.x + r.w) - x, Math.ceil(r.y + r.h) - y);
};
const contiene = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;


// ───────────────────────────── Lienzos ───────────────────────────────────
/** Un <canvas> fuera de la pantalla, con su contexto en `.ctx`. */
function nuevoLienzo(ancho, alto, opaco = false, calidad = 'low') {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(ancho));
  c.height = Math.max(1, Math.round(alto));
  c.ctx = c.getContext('2d', { alpha: !opaco });
  c.ctx.imageSmoothingEnabled = true;
  c.ctx.imageSmoothingQuality = calidad;
  return c;
}

/** Suelta la memoria de un lienzo (Safari tiene un límite total bastante bajo). */
function liberar(...lienzos) {
  for (const c of lienzos) if (c) { c.width = 0; c.height = 0; }
}

const medidor = nuevoLienzo(1, 1).ctx;   // solo para medir texto

/** Desenfoque barato: reducir a la mitad varias veces y volver a ampliar (como en Python).
 *  Guarda sus lienzos intermedios para poder usarse en cada cuadro sin crear nada nuevo. */
class Desenfoque {
  constructor(ancho, alto, niveles) {
    this.bajada = [];
    this.subida = [];
    const tamanos = [];
    let w = ancho, h = alto;
    for (let i = 0; i < niveles; i++) {
      tamanos.push([w, h]);
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
      this.bajada.push(nuevoLienzo(w, h));
    }
    for (let i = tamanos.length - 1; i >= 0; i--) this.subida.push(nuevoLienzo(...tamanos[i]));
  }

  aplicar(fuente) {
    let s = fuente;
    for (const m of [...this.bajada, ...this.subida]) {
      m.ctx.clearRect(0, 0, m.width, m.height);
      m.ctx.drawImage(s, 0, 0, m.width, m.height);
      s = m;
    }
    return s;
  }

  liberar() { liberar(...this.bajada, ...this.subida); }
}

/** Reduce un lienzo grande por un factor cualquiera. Primero a la mitad varias veces (cada
 *  mitad promedia 2 × 2 píxeles, como el smoothscale de pygame) y luego el resto de un paso. */
class Reductor {
  constructor(ancho, alto, factor) {
    this.pasos = [];
    let w = ancho, h = alto;
    for (let i = 0; i < Math.floor(Math.log2(factor)); i++) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      this.pasos.push(nuevoLienzo(w, h, true));
    }
    const fw = Math.max(1, Math.round(ancho / factor)), fh = Math.max(1, Math.round(alto / factor));
    if (!this.pasos.length || fw !== w || fh !== h) this.pasos.push(nuevoLienzo(fw, fh, true));
    this.salida = this.pasos[this.pasos.length - 1];
  }

  aplicar(fuente) {
    let s = fuente;
    for (const m of this.pasos) {
      m.ctx.drawImage(s, 0, 0, m.width, m.height);
      s = m;
    }
    return s;
  }

  liberar() { liberar(...this.pasos); }
}

/** destino += fuente * factor (factor puede ser mayor que 1). El destino usa 'lighter'. */
function sumar(ctx, fuente, factor) {
  while (factor > 0.004) {
    ctx.globalAlpha = Math.min(1, factor);
    ctx.drawImage(fuente, 0, 0);
    factor -= 1;
  }
  ctx.globalAlpha = 1;
}

/** Copia de una imagen a otro tamaño, reduciendo a la mitad por pasos para que se vea nítida. */
function escalarImagen(imagen, ancho, alto) {
  let s = imagen;
  let w = imagen.naturalWidth || imagen.width, h = imagen.naturalHeight || imagen.height;
  while (w / 2 >= ancho && h / 2 >= alto) {
    const m = nuevoLienzo(w / 2, h / 2, false, 'high');
    m.ctx.drawImage(s, 0, 0, m.width, m.height);
    s = m;
    w = m.width;
    h = m.height;
  }
  const final = nuevoLienzo(ancho, alto, false, 'high');
  final.ctx.drawImage(s, 0, 0, final.width, final.height);
  return final;
}

/** Fuente monoespaciada lo más grande posible que quepa en la celda. */
function elegirFuente(altoCelda, anchoCelda) {
  let tam = Math.max(5, Math.floor(altoCelda));
  for (;;) {
    const fuente = `bold ${tam}px ${LETRA_ASCII}`;
    medidor.font = fuente;
    if (tam <= 5 || medidor.measureText('@').width <= anchoCelda * TAMANO_LETRA) return { fuente, tam };
    tam--;
  }
}

/** Medidas de un texto: contorno real de la tinta y medidas de la fuente. */
function medir(fuente, texto) {
  medidor.font = fuente;
  const m = medidor.measureText(texto);
  return {
    izq: m.actualBoundingBoxLeft, der: m.actualBoundingBoxRight,
    asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent,
    w: Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
    h: Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
    avance: m.width,
    fasc: m.fontBoundingBoxAscent, fdesc: m.fontBoundingBoxDescent,
  };
}

/** Atlas: todos los caracteres de la planta, cada uno ya pintado de su color en una casilla.
 *  Dibujar un pedazo de una sola imagen es mucho más rápido que escribir texto miles de veces. */
class Atlas {
  constructor(glifos, fuente, tam) {
    const m = medir(fuente, '@');
    let asc = m.fasc, desc = m.fdesc;
    if (!(asc > 0) || !(desc >= 0)) { asc = tam * 0.8; desc = tam * 0.2; }
    this.sw = 2 * Math.ceil(Math.max(m.avance, tam * 0.6) / 2) + 4;   // tamaño de cada casilla
    this.sh = 2 * Math.ceil((asc + desc) / 2) + 2;
    const porFila = Math.max(1, Math.floor(4096 / this.sw));
    const n = glifos.length;
    this.c = nuevoLienzo(Math.min(n, porFila) * this.sw, Math.ceil(n / porFila) * this.sh);
    this.sx = new Int32Array(n);
    this.sy = new Int32Array(n);
    const x = this.c.ctx;
    x.font = fuente;
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
    const anchos = {};
    // El carácter queda centrado en su casilla, igual que en Python (centro de la celda de texto)
    const baseY = Math.round(this.sh / 2 + (asc - desc) / 2);
    glifos.forEach((g, i) => {
      const sx = (i % porFila) * this.sw, sy = Math.floor(i / porFila) * this.sh;
      this.sx[i] = sx;
      this.sy[i] = sy;
      if (g.c === ' ') return;
      if (!(g.c in anchos)) anchos[g.c] = x.measureText(g.c).width;
      x.fillStyle = rgb(g.color);
      x.fillText(g.c, sx + Math.round(this.sw / 2 - anchos[g.c] / 2), sy + baseY);
    });
  }

  dibujar(ctx, g, x, y) {
    ctx.drawImage(this.c, this.sx[g], this.sy[g], this.sw, this.sh, x, y, this.sw, this.sh);
  }
}


// ───────────────────────── Datos de la planta ────────────────────────────
/** Convierte los datos de planta.js y calcula el calendario de cada flor (igual que Planta). */
function prepararPlanta(datos) {
  const tallos = datos.tallos.map(([x, y, c, r, g, b, d]) => ({ x, y, c, color: [r, g, b], momento: d * T_TALLOS }));
  tallos.sort((a, b) => a.momento - b.momento);
  const elementos = datos.elementos.map((e) => {
    const chars = e.chars.map(([x, y, c, r, g, b, radio, fi, azar]) => ({ x, y, c, color: [r, g, b], radio, fi, azar }));
    let radioMax = 0;
    for (const c of chars) radioMax = Math.max(radioMax, c.radio);
    radioMax = radioMax || 1;
    for (const c of chars) {   // ángulo dentro del capullo: pétalos juntos, más fino en la punta
      c.fiCapullo = c.fi * CAPULLO_ANCHO * (1 - 0.65 * c.radio / radioMax);
    }
    return { nombre: e.nombre, abre: e.abre, adelanto: e.adelanto || 0, base: e.base, eje: e.eje,
             chars, sale: e.sale * T_TALLOS };
  });
  // Las flores se abren por turnos (en el orden en que salieron sus capullos); una flor con
  // «adelanto» se abre antes de su turno, pero nunca antes de que su capullo termine de salir
  const flores = elementos.filter((e) => e.abre).sort((a, b) => a.sale - b.sale);
  flores.forEach((e, i) => {
    const turno = T_TALLOS + T_PAUSA + i * DESFASE - e.adelanto;
    e.abreEn = Math.max(turno, e.sale + T_CAPULLO);
  });
  for (const e of elementos) e.termina = e.abre ? e.abreEn + T_APERTURA : e.sale + T_CAPULLO;
  const fin = Math.max(T_TALLOS, ...elementos.map((e) => e.termina));
  // El mensaje empieza cuando el capullo n.º MENSAJE_AL_ABRIR (en el orden en que salen)
  // se empieza a abrir; si ese capullo no se abre, cuando termina de salir
  const orden = [...elementos].sort((a, b) => a.sale - b.sale);
  const e = orden[Math.min(orden.length, Math.max(1, MENSAJE_AL_ABRIR)) - 1];
  const inicioMensaje = e.abre ? e.abreEn : e.sale + T_CAPULLO;
  return { cols: datos.columnas, filas: datos.filas, proporcion: datos.proporcion,
           tallos, elementos, fin, inicioMensaje };
}


// ───────────────────────────── Mensaje final ─────────────────────────────
/** Una letra lista para dibujar: nítida y desenfocada, en lienzos del mismo tamaño. */
function crearLetra(c, fuente, color, x0, base, margen, niveles) {
  const m = medir(fuente, c);
  const izq = Math.ceil(m.izq) + 2, der = Math.ceil(m.der) + 2;
  const arriba = Math.ceil(m.asc) + 2, abajo = Math.ceil(m.desc) + 2;
  const x = Math.floor(x0 - izq - margen), y = Math.floor(base - arriba - margen);
  const nitida = nuevoLienzo(Math.ceil(x0 - x + der + margen) + 1, Math.ceil(base - y + abajo + margen) + 1);
  nitida.ctx.font = fuente;
  nitida.ctx.fillStyle = rgb(color);
  nitida.ctx.textBaseline = 'alphabetic';
  nitida.ctx.fillText(c, x0 - x, base - y);
  const desenfoque = new Desenfoque(nitida.width, nitida.height, niveles);
  return { nitida, difusa: desenfoque.aplicar(nitida), x, y };
}

/** Los dos renglones del mensaje. Cada letra aparece por separado: sube desde abajo, pasa de
 *  borrosa a nítida y se acomoda con un pequeño rebote. El primer renglón entra de izquierda
 *  a derecha y el nombre se abre desde el centro hacia los lados. */
class Mensaje {
  constructor(zona, inicio, altoCelda) {
    // Tamaño de letra para que el bloque quepa en la zona. Se mide el contorno real de las
    // letras (no el alto de la línea), así los renglones quedan juntos.
    const fuenteCss = (familia, px) => `${px}px ${familia}`;
    const partes = [[MENSAJE[0], 1, FUENTE_TITULO, COLOR_TEXTO],
                    [MENSAJE[1], TAMANO_NOMBRE, FUENTE_NOMBRE, COLOR_NOMBRE]];
    const cajas = partes.map(([texto, k, familia]) => medir(fuenteCss(familia, Math.round(100 * k)), texto));
    const ancho = Math.max(...cajas.map((c) => c.w));
    const alto = cajas[0].h * (1 + ESPACIO_RENGLONES) + cajas[1].h;
    const escala = Math.min(zona.w * 0.86 / ancho, zona.h * 0.55 / alto);

    const renglones = partes.map(([texto, k, familia, color]) => {
      const fuente = fuenteCss(familia, Math.max(10, Math.round(100 * k * escala)));
      return { texto, fuente, caja: medir(fuente, texto), color };
    });
    const hueco = Math.round(renglones[0].caja.h * ESPACIO_RENGLONES);
    const total = renglones[0].caja.h + hueco + renglones[1].caja.h;
    let y = zona.y + Math.round(zona.h * 0.42) - Math.floor(total / 2);   // un poco arriba: debajo va el botón

    this.letras = [];
    let bloque = null;
    let empieza = inicio;
    const centroX = zona.x + Math.floor(zona.w / 2);
    renglones.forEach(({ texto, fuente, caja, color }, n) => {
      const origen = centroX - Math.floor(caja.w / 2) + caja.izq;   // renglón centrado
      const base = y + caja.asc;
      const niveles = Math.max(1, Math.round(Math.log2(Math.max(2, caja.h * 0.15))));
      const margen = 2 ** (niveles + 1);
      const chars = Array.from(texto);
      const centro = (chars.length - 1) / 2;
      medidor.font = fuente;
      chars.forEach((c, i) => {
        if (c === ' ') return;
        // posición dentro del renglón (respeta el kerning)
        const x = medidor.measureText(chars.slice(0, i + 1).join('')).width - medidor.measureText(c).width;
        const orden = n === 0 ? i : Math.abs(i - centro) * 1.4;   // cascada · desde el centro
        const letra = crearLetra(c, fuente, color, origen + x, base, margen, niveles);
        medidor.font = fuente;
        letra.t0 = empieza + orden * PASO_LETRA;
        letra.subida = caja.h * 0.45;
        this.letras.push(letra);
      });
      const r = rect(centroX - Math.floor(caja.w / 2), y, caja.w, caja.h);
      bloque = bloque ? union(bloque, r) : r;
      empieza += (chars.length - 1) * PASO_LETRA * 0.75 + T_LETRA * 0.5;   // el nombre entra antes de que termine el 1.º
      y += caja.h + hueco;
    });
    this.bloque = bloque;                                  // dónde quedó el texto
    const ultima = Math.max(...this.letras.map((l) => l.t0));
    this.fin = ultima + T_LETRA;                           // cuándo termina de aparecer

    // Destellos (apagados si DESTELLOS = 0): estrellitas que titilan alrededor del texto
    this.destellos = [];
    this.destellosT = ultima + T_LETRA * 0.5;
    if (DESTELLOS > 0) {
      const libre = inflar(bloque, bloque.h * 0.4, bloque.h * 0.3);
      const area = recortar(inflar(libre, libre.w * 0.3, libre.h * 0.8), zona);
      const { fuente } = elegirFuente(Math.max(8, Math.round(altoCelda * 2.4)), altoCelda * 2.4 * 0.5);
      const azar = azarCon(11);
      const colores = [[255, 214, 232], [255, 238, 205], [248, 160, 200]];
      for (let i = 0; i < DESTELLOS * 50; i++) {      // intentos limitados por si no hay espacio
        if (this.destellos.length >= DESTELLOS || area.w <= 0 || area.h <= 0) break;
        const x = area.x + azar() * area.w, yy = area.y + azar() * area.h;
        if (contiene(libre, x, yy)) continue;
        const color = colores[Math.floor(azar() * colores.length)];
        const c = "*+.*+'"[Math.floor(azar() * 6)];
        const m = medir(fuente, c);
        const glifo = nuevoLienzo(Math.ceil(m.avance) + 4, Math.ceil(altoCelda * 3.4) + 4);
        glifo.ctx.font = fuente;
        glifo.ctx.fillStyle = rgb(color);
        glifo.ctx.textAlign = 'center';
        glifo.ctx.textBaseline = 'middle';
        glifo.ctx.fillText(c, glifo.width / 2, glifo.height / 2);
        this.destellos.push({ glifo, x: Math.round(x - glifo.width / 2), y: Math.round(yy - glifo.height / 2),
                              fase: azar() * 2 * Math.PI, periodo: 1.6 + azar() * 1.8 });
      }
    }
  }

  dibujarTexto(ctx, t, opacidad) {
    for (const l of this.letras) {
      const k = (t - l.t0) / T_LETRA;
      if (k <= 0) continue;
      const dy = Math.round((1 - rebote(k)) * l.subida);                // sube y se acomoda
      const aDifusa = suave(0, 0.3, k) * (1 - suave(0.4, 1, k));        // primero borrosa...
      const aNitida = suave(0.2, 0.85, k);                              // ...luego nítida
      if (aDifusa > 0.01) {
        ctx.globalAlpha = opacidad * aDifusa;
        ctx.drawImage(l.difusa, l.x, l.y + dy);
      }
      if (aNitida > 0.01) {
        ctx.globalAlpha = opacidad * aNitida;
        ctx.drawImage(l.nitida, l.x, l.y + dy);
      }
    }
    ctx.globalAlpha = 1;
  }

  dibujarDestellos(ctx, t) {
    if (!this.destellos.length) return;
    const aparece = suave(this.destellosT, this.destellosT + 1.5, t);
    if (aparece <= 0) return;
    for (const d of this.destellos) {
      const brillo = Math.max(0, Math.sin(2 * Math.PI * t / d.periodo + d.fase)) ** 2;
      if (brillo > 0.02) {
        ctx.globalAlpha = brillo * aparece;
        ctx.drawImage(d.glifo, d.x, d.y);
      }
    }
    ctx.globalAlpha = 1;
  }

  liberar() {
    for (const l of this.letras) liberar(l.nitida, l.difusa);
    for (const d of this.destellos) liberar(d.glifo);
  }
}


// ──────────────────────────────── Sorpresa ───────────────────────────────
/** El gatito que sale del centro y va creciendo mientras suena la canción. */
class Sorpresa {
  constructor(imagen, sonido, lluvia = null) {
    this.imagen = imagen;
    this.sonido = sonido;
    this.lluvia = lluvia;
    this.base = null;
    this.desvanecido = null;
    this.reiniciar();
  }

  get disponible() { return this.imagen.complete && this.imagen.naturalWidth > 0; }
  get activa() { return this.abierta !== null; }

  /** Otro gatito para la próxima vez que se abra (la animación es la misma). */
  cambiarImagen(imagen) {
    if (imagen === this.imagen) return;
    this.imagen = imagen;
    if (this.base) liberar(...this.base.copias);
    this.base = null;
  }

  reiniciar() {
    this.abierta = this.cerrada = null;           // momentos en que se abrió y se cerró
    this._detener();
    if (this.lluvia) this.lluvia.limpiar();
  }

  abrir(t) {
    this.abierta = t;
    this.cerrada = null;
    const d = this.sonido && this.sonido.duration;
    this.duracion = Math.max(1, Number.isFinite(d) && d > 0 ? d : 8);
    if (this.lluvia) this.lluvia.programar(LLUVIA_AL_ABRIR ? t + 0.6 : t + this.duracion);
    if (this.sonido) {
      this._detener();
      try { this.sonido.currentTime = 0; } catch (_) { /* todavía sin cargar */ }
      const p = this.sonido.play();
      if (p && p.catch) p.catch((e) => console.warn('No se pudo reproducir la canción:', e));
    }
  }

  cerrar(t) {
    if (this.abierta !== null && this.cerrada === null) {
      this.cerrada = t;
      this.tamanoAlCerrar = this._tamano(t);
      this._desvanecer(500);
      if (this.lluvia) this.lluvia.cortar(t);
    }
  }

  /** Pausa o reanuda la canción junto con la animación. */
  pausar(pausa) {
    if (!this.sonido) return;
    if (pausa) {
      this.sonabaAntes = !this.sonido.paused;
      this.sonido.pause();
    } else if (this.sonabaAntes && this.abierta !== null && this.cerrada === null) {
      const p = this.sonido.play();
      if (p && p.catch) p.catch(() => {});
    }
  }

  _detener() {
    if (this.desvanecido) cancelAnimationFrame(this.desvanecido);
    this.desvanecido = null;
    if (this.sonido) {
      this.sonido.pause();
      try { this.sonido.volume = 1; } catch (_) { /* iPhone: el volumen no se puede cambiar */ }
    }
  }

  _desvanecer(ms) {
    const s = this.sonido;
    if (!s) return;
    if (this.desvanecido) cancelAnimationFrame(this.desvanecido);
    const inicio = performance.now(), volumen = s.volume;
    const paso = () => {
      const k = (performance.now() - inicio) / ms;
      if (k >= 1) {
        this._detener();
        return;
      }
      try { s.volume = volumen * (1 - k); } catch (_) { /* iPhone */ }
      this.desvanecido = requestAnimationFrame(paso);
    };
    this.desvanecido = requestAnimationFrame(paso);
  }

  /** Tamaño del gatito (1 = tamaño final) mientras está abierto. */
  _tamano(t) {
    const x = t - this.abierta;
    if (x < 0.8) return 0.55 * rebote(x / 0.8);                       // sale del centro con un rebote...
    if (x < this.duracion) return 0.55 + 0.45 * suave(0.8, this.duracion, x);   // ...y crece mientras dura la canción
    return 1 + 0.015 * Math.sin(2 * Math.PI * (x - this.duracion) / 2.6);       // al final, respira
  }

  /** [tamaño del gatito, cuánto oscurecer la tarjeta] en el instante t. */
  estado(t) {
    if (this.abierta === null) return [0, 0];
    if (this.cerrada === null) return [this._tamano(t), OSCURECER * suave(0, 0.45, t - this.abierta)];
    const k = suave(0, 0.5, t - this.cerrada);
    if (k >= 1) {                                                     // terminó de cerrarse
      this.abierta = this.cerrada = null;
      return [0, 0];
    }
    const oscuro = OSCURECER * suave(0, 0.45, this.cerrada - this.abierta) * (1 - k);
    return [this.tamanoAlCerrar * (1 - k), oscuro];
  }

  dibujar(ctx, t, tamano, ancho, alto) {
    if (tamano <= 0.003 || !this.disponible) return;
    if (!this.base || this.base.ancho !== ancho || this.base.alto !== alto) {   // tamaño final para esta ventana
      if (this.base) liberar(...this.base.copias);
      const iw = this.imagen.naturalWidth, ih = this.imagen.naturalHeight;
      const escala = Math.min(ancho * TAMANO_GATITO / iw, alto * 0.62 / ih);
      const grande = escalarImagen(this.imagen, Math.max(1, Math.round(iw * escala)), Math.max(1, Math.round(ih * escala)));
      const mitad = escalarImagen(grande, grande.width / 2, grande.height / 2);
      const cuarto = escalarImagen(mitad, mitad.width / 2, mitad.height / 2);
      this.base = { ancho, alto, w: grande.width, h: grande.height, copias: [grande, mitad, cuarto] };
    }
    const { w, h, copias } = this.base;
    const imagen = tamano > 0.5 ? copias[0] : tamano > 0.25 ? copias[1] : copias[2];
    ctx.save();
    ctx.translate(Math.floor(ancho / 2), Math.floor(alto / 2));
    if (this.cerrada === null) {                  // sale girando un poquito y se endereza
      const giro = -12 * (1 - salidaSuave((t - this.abierta) / 1.1));
      if (Math.abs(giro) > 0.05) ctx.rotate(-giro * Math.PI / 180);
    }
    ctx.drawImage(imagen, -w * tamano / 2, -h * tamano / 2, w * tamano, h * tamano);
    ctx.restore();
  }
}


// ─────────────────────────── Lluvia de gatitos ───────────────────────────
/** Los dibujos caen desde arriba meciéndose un poco, cruzan la pantalla y se van por abajo.
 *  Cada uno cae LLUVIA_REPETICIONES veces, en desorden y repartidos a lo ancho. */
class Lluvia {
  constructor(rutas) {
    this.imagenes = rutas.map((ruta) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = ruta;
      return img;
    });
    this.gotas = [];
    this.corte = Infinity;
    this.escaladas = [];
    this.lado = 0;
  }

  /** Prepara la lluvia para que empiece en el instante `inicio`. */
  programar(inicio) {
    const n = this.imagenes.length;
    const orden = [];
    for (let r = 0; r < LLUVIA_REPETICIONES; r++) {
      const vuelta = [...Array(n).keys()].sort(() => Math.random() - 0.5);
      if (orden.length && vuelta[0] === orden[orden.length - 1]) vuelta.push(vuelta.shift());
      orden.push(...vuelta);
    }
    const total = orden.length;
    const recientes = [];
    this.gotas = orden.map((img, j) => {
      let x = 0.5;
      for (let intento = 0; intento < 12; intento++) {   // lejos de los que acaban de salir
        x = 0.08 + Math.random() * 0.84;
        if (recientes.every((r) => Math.abs(r - x) > 0.22)) break;
      }
      recientes.push(x);
      if (recientes.length > 2) recientes.shift();
      return {
        img, x,
        sale: inicio + (j / total) * LLUVIA_DURACION + Math.random() * 0.25,
        caida: LLUVIA_CAIDA[0] + Math.random() * (LLUVIA_CAIDA[1] - LLUVIA_CAIDA[0]),
        escala: 0.85 + Math.random() * 0.3,
        mece: 0.015 + Math.random() * 0.025,              // cuánto se mece (respecto al ancho)
        periodo: 1.8 + Math.random() * 1.4,
        fase: Math.random() * 2 * Math.PI,
        giro: (Math.random() - 0.5) * 40,                  // grados
        bamboleo: 8 + Math.random() * 12,
      };
    });
    this.corte = Infinity;
  }

  /** Ya no salen más después de t (los que van cayendo terminan su camino). */
  cortar(t) { this.corte = Math.min(this.corte, t); }

  limpiar() { this.gotas = []; }

  _escalada(i, lado) {
    if (lado !== this.lado) {
      liberar(...this.escaladas);
      this.escaladas = [];
      this.lado = lado;
    }
    const img = this.imagenes[i];
    if (!this.escaladas[i] && img.complete && img.naturalWidth > 0) {
      const k = lado / Math.sqrt(img.naturalWidth * img.naturalHeight);   // todos con más o menos la misma área
      this.escaladas[i] = escalarImagen(img, Math.max(1, Math.round(img.naturalWidth * k)),
                                        Math.max(1, Math.round(img.naturalHeight * k)));
    }
    return this.escaladas[i];
  }

  dibujar(ctx, t, ancho, alto) {
    if (!this.gotas.length) return;
    const lado = Math.round(TAMANO_LLUVIA * Math.min(ancho, alto));
    let pendientes = 0;
    for (const g of this.gotas) {
      if (g.sale > this.corte) continue;
      const k = (t - g.sale) / g.caida;
      if (k > 1) continue;
      pendientes++;
      if (k < 0) continue;
      const img = this._escalada(g.img, lado);
      if (!img) continue;
      const w = img.width * g.escala, h = img.height * g.escala;
      const r = Math.hypot(w, h) / 2;                      // así entra y sale completo aunque esté girado
      const onda = Math.sin(2 * Math.PI * t / g.periodo + g.fase);
      const x = g.x * ancho + onda * g.mece * ancho;
      const y = -r + k * (alto + 2 * r);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((g.giro + g.bamboleo * Math.sin(2 * Math.PI * t / (g.periodo * 1.3) + g.fase)) * Math.PI / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
    if (!pendientes) this.gotas = [];                      // ya se fueron todos
  }
}


// ─────────────────────────────── Escena ──────────────────────────────────
/** Lo que depende del tamaño de la ventana: letras, capas y posiciones. */
class Escena {
  constructor(planta, ancho, alto) {
    this.planta = planta;
    this.ancho = ancho;
    this.alto = alto;
    const { cols, filas, proporcion } = planta;
    const unidades = cols * proporcion;               // ancho del arte, en altos de celda
    this.horizontal = ancho >= alto * 1.15;           // mensaje a la derecha (o abajo)
    let ch = this.horizontal
      ? Math.min(alto / (filas + 4), ancho * 0.5 / (unidades + 4))
      : Math.min(alto * 0.78 / (filas + 2), ancho / (unidades + 4));
    ch = this.ch = Math.max(4, Math.floor(ch));
    const cw = this.cw = ch * proporcion;
    const b = this.margen = 2 * ch;                   // holgura alrededor del ramo para el balanceo
    const tam = this.tam = [Math.round(cols * cw) + 2 * b, filas * ch + 2 * b];
    const { fuente, tam: tamLetra } = elegirFuente(ch, cw);

    // Dónde va el ramo mientras crece (centrado) y al final, y la zona libre para el mensaje
    let centrado = [Math.floor((ancho - tam[0]) / 2), Math.floor((alto - tam[1]) / 2)];
    let final, zona;
    if (this.horizontal) {             // pantalla ancha: el ramo se hace a la izquierda
      final = [Math.max(0, Math.round(ancho * 0.29 - tam[0] / 2)), centrado[1]];
      const izquierda = final[0] + tam[0] - b;
      zona = rect(izquierda, 0, ancho - izquierda, alto);
    } else if (MENSAJE_ARRIBA) {       // el ramo crece desde abajo y el mensaje va arriba
      centrado = final = [centrado[0], alto - Math.round(alto * 0.005) - tam[1] + b];
      zona = rect(0, 0, ancho, final[1] + b);
    } else {                           // el ramo crece desde abajo y el mensaje va abajo
      final = [centrado[0], Math.round(alto * 0.02) - b];
      const arriba = final[1] + tam[1] - b;
      zona = rect(0, arriba, ancho, alto - arriba);
    }
    this.centrado = centrado;
    this.final = final;
    // El mensaje empieza cuando se abre el capullo elegido (MENSAJE_AL_ABRIR); si el ramo tiene
    // que hacerle lugar, se desliza mientras sigue floreciendo y el texto sale a medio camino.
    const seMueve = final[0] !== centrado[0] || final[1] !== centrado[1];
    this.deslizaDesde = planta.inicioMensaje - (seMueve ? 0.6 * T_DESLIZAR : 0);
    this.mensaje = new Mensaje(zona, planta.inicioMensaje, ch);

    // Botón de la sorpresa: centrado debajo del mensaje; aparece cuando ya están las flores y las letras
    const altoBoton = Math.max(22, Math.round(Math.min(ancho, alto) * TAMANO_BOTON));
    const abajo = this.mensaje.bloque.y + this.mensaje.bloque.h;
    const y = Math.min(abajo + Math.max(altoBoton, Math.min((zona.y + zona.h - abajo) * 0.5, altoBoton * 1.8)),
                       alto - altoBoton * 0.8);
    this.boton = { centro: [zona.x + Math.floor(zona.w / 2), Math.round(y)], alto: altoBoton,
                   aparece: Math.max(planta.fin, this.mensaje.fin) + 0.4 };

    // Atlas con todos los caracteres: tallos, tallos aclarados (la punta que crece) y flores
    const glifos = [];
    for (const s of planta.tallos) glifos.push({ c: s.c, color: s.color });
    for (const s of planta.tallos) glifos.push({ c: s.c, color: mezclar(s.color, [255, 255, 230], 0.65) });
    for (const e of planta.elementos) for (const c of e.chars) glifos.push({ c: c.c, color: c.color });
    const atlas = this.atlas = new Atlas(glifos, fuente, tamLetra);
    const enRejilla = (x, y) => [Math.round(b + (x + 0.5) * cw - atlas.sw / 2), Math.round(b + (y + 0.5) * ch - atlas.sh / 2)];
    const nt = planta.tallos.length;
    this.tallos = planta.tallos.map((s, i) => {
      const [px, py] = enRejilla(s.x, s.y);
      return { g: i, gb: nt + i, momento: s.momento, px, py };
    });
    let g = 2 * nt;
    this.elementos = planta.elementos.map((e) => ({
      e,
      chars: e.chars.map((c) => {
        const [px, py] = enRejilla(c.x, c.y);
        return { g: g++, radio: c.radio, fi: c.fi, fiCapullo: c.fiCapullo, azar: c.azar, px, py };
      }),
    }));

    // Capas
    this.lienzo = nuevoLienzo(ancho, alto, true);     // todo lo que brilla, en cada cuadro
    this.fija = nuevoLienzo(tam[0], tam[1], true);    // el ramo con lo que ya terminó de crecer
    // El resplandor se calcula en chico: 1/4 en la ventana original, proporcional en pantallas más finas
    this.reductor = new Reductor(ancho, alto, Math.max(4, 4 * ch / DISENO_CELDA));
    const chico = this.reductor.salida;
    this.desenfoque1 = new Desenfoque(chico.width, chico.height, 1);
    this.desenfoque4 = new Desenfoque(chico.width, chico.height, 4);
    this.luz = nuevoLienzo(chico.width, chico.height, true);
    this.fondo = this._fondo(ancho, alto);

    // Única parte de la ventana donde puede haber caracteres: el ramo (en todo su camino si
    // se desliza) con holgura, y el mensaje si tiene brillo o destellos
    let viva = inflar(union(rect(...centrado, ...tam), rect(...final, ...tam)), 4 * ch, 4 * ch);
    if (RESPLANDOR_TEXTO > 0 || DESTELLOS) viva = union(viva, zona);
    this.zonaViva = enteros(recortar(viva, rect(0, 0, ancho, alto)));
    this.cuadro = 0;
    this.listos = 0;                 // cuántos caracteres de tallo ya están en la capa fija
    this.terminados = new Set();     // flores y capullos ya fijos
  }

  /** Degradado radial (más claro al centro) con un grano casi invisible que evita escalones. */
  _fondo(ancho, alto) {
    const lado = 64;
    const vineta = nuevoLienzo(lado, lado);
    const img = vineta.ctx.createImageData(lado, lado);
    for (let y = 0; y < lado; y++) {
      for (let x = 0; x < lado; x++) {
        const r = Math.hypot(x - (lado - 1) / 2, y - (lado - 1) / 2) / (lado / 2);
        const c = mezclar(FONDO_CENTRO, FONDO_BORDE, Math.min(1, r) ** 1.5);
        img.data.set([c[0], c[1], c[2], 255], (y * lado + x) * 4);
      }
    }
    vineta.ctx.putImageData(img, 0, 0);

    const ladoGrano = 128, azar = azarCon(7);
    const grano = nuevoLienzo(ladoGrano, ladoGrano);
    const g = grano.ctx.createImageData(ladoGrano, ladoGrano);
    for (let i = 0; i < ladoGrano * ladoGrano; i++) {
      const v = Math.floor(azar() * 3);                // 0 a 2 niveles de brillo
      g.data.set([v, v, v, 255], i * 4);
    }
    grano.ctx.putImageData(g, 0, 0);

    const fondo = nuevoLienzo(ancho, alto, true, 'high');
    fondo.ctx.drawImage(vineta, 0, 0, ancho, alto);
    fondo.ctx.globalCompositeOperation = 'lighter';
    fondo.ctx.fillStyle = fondo.ctx.createPattern(grano, 'repeat');
    fondo.ctx.fillRect(0, 0, ancho, alto);
    fondo.ctx.globalCompositeOperation = 'source-over';
    liberar(vineta, grano);
    return fondo;
  }

  // ── Crecimiento ──
  /** Pasa a la capa fija los tallos que ya salieron y las flores ya abiertas. */
  _fijarHasta(t) {
    const F = this.fija.ctx;
    while (this.listos < this.tallos.length && this.tallos[this.listos].momento <= t) {
      const s = this.tallos[this.listos];
      this.atlas.dibujar(F, s.g, s.px, s.py);
      this.listos++;
    }
    this.elementos.forEach(({ e, chars }, n) => {
      if (!this.terminados.has(n) && t >= e.termina) {
        for (const c of chars) this.atlas.dibujar(F, c.g, c.px, c.py);
        this.terminados.add(n);
      }
    });
  }

  /** Los caracteres de tallo más recientes se dibujan más claros: la punta que crece. */
  _puntas(L, t, ox, oy, ventana = 0.35) {
    for (let i = this.listos - 1; i >= 0 && this.tallos[i].momento > t - ventana; i--) {
      const s = this.tallos[i];
      this.atlas.dibujar(L, s.gb, s.px + ox, s.py + oy);
    }
  }

  /** Dibuja una flor o capullo que todavía está creciendo o abriéndose. */
  _flor(L, e, chars, t, ox, oy) {
    if (t < e.sale) return;
    const crece = salidaSuave((t - e.sale) / T_CAPULLO);
    let abre, largo, ancho;
    if (e.abre) {
      abre = suave(e.abreEn, e.abreEn + T_APERTURA, t);
      largo = crece * (CAPULLO_LARGO + (1 - CAPULLO_LARGO) * abre);
      ancho = CAPULLO_ANCHO * 0.7 + (1 - CAPULLO_ANCHO * 0.7) * abre;
    } else {
      abre = 1; largo = crece; ancho = 1;
    }
    const visibles = Math.min(1, 2.6 * ancho * largo * largo);   // casi la misma densidad aunque esté cerrada
    const { ch, margen: b, atlas } = this;
    const cx = ox + b + e.base[0] * ch, cy = oy + b + e.base[1] * ch;
    const mx = atlas.sw / 2, my = atlas.sh / 2;
    for (const c of chars) {
      if (c.azar > visibles) continue;
      const ang = e.eje + c.fiCapullo + (c.fi - c.fiCapullo) * abre;
      const rr = c.radio * largo * ch;
      atlas.dibujar(L, c.g, Math.round(cx + rr * Math.cos(ang) - mx), Math.round(cy + rr * Math.sin(ang) - my));
    }
  }

  // ── Movimiento final ──
  _desplazamiento(fila, t, amplitud) {
    const altura = sujetar(1 - fila / Math.max(1, this.planta.filas - 1), 0, 1);   // 1 arriba, 0 abajo
    const fase = 2 * Math.PI * t / PERIODO_BALANCEO;
    const onda = Math.sin(fase - 0.8 * altura) + 0.3 * Math.sin(2.7 * fase - 1.6 * altura + 1.3);
    return Math.round(amplitud * BALANCEO * this.cw * altura ** RIGIDEZ * onda / 1.3);
  }

  /** Resplandor: todo lo dibujado, reducido y desenfocado, sumado y atenuado. */
  _resplandor(intensidad) {
    const chico = this.reductor.aplicar(this.lienzo);
    const d1 = this.desenfoque1.aplicar(chico), d4 = this.desenfoque4.aplicar(chico);
    const x = this.luz.ctx, { width: w, height: h } = this.luz;
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'lighter';
    sumar(x, d1, 0.9);
    sumar(x, d4, 1.6);
    const v = Math.round(255 * intensidad);            // multiplicar por gris = atenuar
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
  }

  /** oscuro: cuánto oscurecer la tarjeta (sorpresa abierta). */
  dibujar(ctx, t, oscuro = 0) {
    const fin = this.planta.fin;
    // Si el ramo tiene que hacerle lugar al mensaje, se desliza (sin dejar de crecer ni de mecerse)
    const lado = suave(this.deslizaDesde, this.deslizaDesde + T_DESLIZAR, t);
    const ox = Math.round(this.centrado[0] + (this.final[0] - this.centrado[0]) * lado);
    const oy = Math.round(this.centrado[1] + (this.final[1] - this.centrado[1]) * lado);
    this._fijarHasta(t);
    const L = this.lienzo.ctx, z = this.zonaViva;
    L.fillStyle = '#000';
    L.fillRect(z.x, z.y, z.w, z.h);
    let intensidad;
    if (t < fin) {                     // creciendo y floreciendo
      L.drawImage(this.fija, ox, oy);
      this._puntas(L, t, ox, oy);
      this.elementos.forEach(({ e, chars }, n) => {
        if (!this.terminados.has(n)) this._flor(L, e, chars, t, ox, oy);
      });
      intensidad = RESPLANDOR_MIN;
    } else {                           // ya floreció: se mece y el resplandor respira
      const amplitud = suave(fin, fin + 2.5, t);
      const [tw] = this.tam, b = this.margen, ch = this.ch;
      for (let f = 0; f < this.planta.filas; f++) {
        const y = b + f * ch;
        L.drawImage(this.fija, 0, y, tw, ch, ox + this._desplazamiento(f, t - fin, amplitud), oy + y, tw, ch);
      }
      const respiro = 0.5 - 0.5 * Math.cos(2 * Math.PI * (t - fin) / PERIODO_RESPLANDOR);
      intensidad = RESPLANDOR_MIN + (RESPLANDOR_MAX - RESPLANDOR_MIN) * respiro;
    }
    if (RESPLANDOR_TEXTO > 0) this.mensaje.dibujarTexto(L, t, RESPLANDOR_TEXTO);   // solo da el brillo
    this.mensaje.dibujarDestellos(L, t);

    // Cambia despacio, así que basta recalcularlo un cuadro sí y otro no
    this.cuadro++;
    if (this.cuadro % 2 === 1) this._resplandor(intensidad);

    // Imagen final = (el fondo o el carácter, el más claro) + resplandor: el gris carbón no se
    // suma a los caracteres, así las flores no se deslavan y conservan sus colores.
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(this.fondo, 0, 0);
    if (z.w > 0 && z.h > 0) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.drawImage(this.lienzo, z.x, z.y, z.w, z.h, z.x, z.y, z.w, z.h);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.luz, 0, 0, this.ancho, this.alto);
    ctx.globalCompositeOperation = 'source-over';
    if (oscuro > 0) {                  // las flores se oscurecen, el texto no
      ctx.globalAlpha = oscuro;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, this.ancho, this.alto);
      ctx.globalAlpha = 1;
    }
    this.mensaje.dibujarTexto(ctx, t, OPACIDAD_TEXTO);   // el texto nítido, encima de todo
  }

  liberar() {
    liberar(this.lienzo, this.fija, this.luz, this.fondo, this.atlas.c);
    this.reductor.liberar();
    this.desenfoque1.liberar();
    this.desenfoque4.liberar();
    this.mensaje.liberar();
  }
}


// ─────────────────────────────── Programa ────────────────────────────────
async function cargarFuentes() {
  if (!('FontFace' in window) || !document.fonts) return;
  const cargas = ARCHIVOS_FUENTES.map(([familia, archivo, descriptores]) =>
    new FontFace(familia, `url("${archivo}")`, descriptores).load()
      .then((f) => document.fonts.add(f))
      .catch((e) => console.warn(`No pude cargar la fuente ${archivo}; se usará una con serifas del sistema.`, e)));
  // Si tardan demasiado, se sigue con las del sistema
  await Promise.race([Promise.all(cargas), new Promise((r) => setTimeout(r, 6000))]);
}

function avisar(texto) {
  const p = document.createElement('p');
  p.className = 'aviso';
  p.textContent = texto;
  document.body.appendChild(p);
}

async function iniciar() {
  if (!window.PLANTA) {
    avisar('Falta planta.js: genéralo con «python exportar_web.py» y ponlo junto a index.html.');
    return;
  }
  const planta = prepararPlanta(window.PLANTA);
  let botonesListos = false;
  const gatitos = GATITOS.map(([archivo, nombre]) => {
    const g = { img: new Image(), nombre, fallo: false };
    g.img.decoding = 'async';
    g.img.onerror = () => {
      g.fallo = true;
      console.warn(`No pude abrir la imagen «${archivo}».`);
      if (botonesListos) revisarCambiar();
    };
    g.img.src = archivo;
    return g;
  });
  let elegido = 0;                           // el gatito que sale al presionar
  await cargarFuentes();

  const lienzo = document.getElementById('tarjeta');
  const envoltura = document.getElementById('envoltura');
  const boton = document.getElementById('boton');
  const etiqueta = document.getElementById('etiqueta');
  const cambiar = document.getElementById('cambiar');
  const miniatura = document.getElementById('miniatura');
  const cancion = document.getElementById('cancion');
  const lluvia = LLUVIA_ACTIVA ? new Lluvia(LLUVIA_IMAGENES) : null;
  const sorpresa = new Sorpresa(gatitos[0].img, cancion, lluvia);
  lienzo.setAttribute('aria-label', `Lirios en arte ASCII que florecen. ${MENSAJE.join(', ')}.`);
  etiqueta.textContent = TEXTO_BOTON;
  botonesListos = true;
  revisarCambiar();

  let ctx = null, escena = null, ancho = 0, alto = 0, dpr = 1;
  let t = 0, pausa = false, reajustar = null;
  let ultimoMovimiento = performance.now(), ratonVisible = true;

  // Para probar: ?t=12 empieza en el segundo 12 · ?t=12&pausa se queda quieta ahí (ESPACIO sigue)
  const parametros = new URLSearchParams(location.search);
  const salto = parseFloat(parametros.get('t'));
  if (Number.isFinite(salto) && salto > 0) t = salto;
  if (parametros.has('pausa')) pausa = true;

  /** (Re)hace la escena para el tamaño actual de la ventana. */
  function ajustar() {
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const cssW = window.innerWidth, cssH = window.innerHeight;
    const w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
    lienzo.style.width = `${cssW}px`;
    lienzo.style.height = `${cssH}px`;
    if (escena && w === ancho && h === alto) return;
    ancho = w;
    alto = h;
    lienzo.width = ancho;
    lienzo.height = alto;
    ctx = lienzo.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    if (escena) escena.liberar();
    escena = new Escena(planta, ancho, alto);
    colocarBoton();
  }

  // ── Botón de vidrio (un <button> de verdad, encima del lienzo) ──
  let ultimoEstilo = '';
  function colocarBoton() {
    const { centro, alto: a } = escena.boton;
    const fuente100 = `100px ${FUENTE_NOMBRE}`;
    const m = medir(fuente100, TEXTO_BOTON);
    const escalaTexto = 0.40 * a / Math.max(1, m.h);   // el texto mide el 40 % del alto del botón
    const anchoBoton = Math.max(Math.round(a * 2.6), Math.round(m.w * escalaTexto + a * 1.4));
    const niveles = Math.max(1, Math.round(Math.log2(Math.max(2, a * 0.22))));   // qué tan esmerilado
    const s = envoltura.style, sb = boton.style, sc = cambiar.style;
    s.left = `${centro[0] / dpr}px`;
    s.top = `${centro[1] / dpr}px`;
    s.setProperty('--vidrio', `${(0.45 * 2 ** niveles / dpr).toFixed(2)}px`);   // para los dos botones
    s.setProperty('--orilla', `${Math.max(0.5, a * 0.03 / dpr).toFixed(2)}px`);
    sb.width = `${anchoBoton / dpr}px`;
    sb.height = `${a / dpr}px`;
    sb.fontSize = `${100 * escalaTexto / dpr}px`;
    // El botón redondo, a la derecha de «Presiona aquí» (que sigue centrado) y a su misma altura
    const d = diametroCambio = Math.round(Math.max(a * TAMANO_CAMBIO, CAMBIO_MINIMO * dpr));
    sc.width = sc.height = `${d / dpr}px`;
    sc.left = `${(anchoBoton + a * 0.3) / dpr}px`;
    // Centrado con «Presiona aquí»; si así taparía el mensaje (pantallas cortas), baja un poco
    const tope = escena.mensaje.bloque.y + escena.mensaje.bloque.h + a * 0.3;
    const arriba = Math.max(centro[1] - d / 2, tope);
    sc.top = `${(arriba - (centro[1] - a / 2)) / dpr}px`;
    miniaturaHecha = '';
    // Centrar la tinta del texto (no la caja de la fuente), como en Python
    let dx = 0, dy = 0;
    if (m.fasc > 0) {
      dx = (m.avance / 2 - (m.der - m.izq) / 2) * escalaTexto;
      dy = (((m.asc - m.desc) - (m.fasc - m.fdesc)) / 2) * escalaTexto;
    }
    etiqueta.style.transform = `translate(${(dx / dpr).toFixed(2)}px, ${(dy / dpr).toFixed(2)}px)`;
    ultimoEstilo = '';
  }

  function actualizarBoton(mostrar) {
    const k = (t - escena.boton.aparece) / 0.6;
    const escala = rebote(k);
    const visible = mostrar && k > 0 && escala >= 0.06;
    if (envoltura.hidden === visible) envoltura.hidden = !visible;
    // Cuando termina de aparecer, un brillo suave late alrededor: así se nota que es un botón
    const late = visible && k >= 1;
    if (boton.classList.contains('late') !== late) boton.classList.toggle('late', late);
    if (!visible) return;
    const opacidad = suave(0, 0.4, k).toFixed(3);
    const estilo = `${escala.toFixed(4)}|${opacidad}`;
    if (estilo !== ultimoEstilo) {           // solo se toca el estilo mientras está apareciendo
      ultimoEstilo = estilo;
      envoltura.style.transform = `translate(-50%, -50%) scale(${escala.toFixed(4)})`;
      boton.style.opacity = opacidad;        // en cada botón y no en la envoltura: así el vidrio
      cambiar.style.opacity = opacidad;      // sigue desenfocando lo que tiene detrás
    }
    dibujarMiniatura();
  }

  // ── Botón redondo: cambia de gatito y muestra en miniatura el que va a salir ──
  let miniaturaHecha = '', diametroCambio = 0;
  function dibujarMiniatura() {
    if (cambiar.hidden) return;
    const g = gatitos[elegido];
    const d = Math.max(1, Math.round(diametroCambio * 0.68));   // cabe dentro del círculo
    const clave = `${elegido}|${d}`;
    if (clave === miniaturaHecha || !g.img.complete || !g.img.naturalWidth) return;
    miniaturaHecha = clave;
    miniatura.width = miniatura.height = d;
    miniatura.style.width = miniatura.style.height = `${d / dpr}px`;
    const iw = g.img.naturalWidth, ih = g.img.naturalHeight, k = d / Math.max(iw, ih);
    const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
    const chica = escalarImagen(g.img, w, h);
    const c = miniatura.getContext('2d');
    c.clearRect(0, 0, d, d);
    c.drawImage(chica, Math.round((d - w) / 2), Math.round((d - h) / 2));
    liberar(chica);
  }

  /** El botón redondo solo aparece si hay por lo menos dos gatitos que sí cargaron. */
  function revisarCambiar() {
    const usables = gatitos.filter((g) => !g.fallo).length;
    cambiar.hidden = usables < 2;
    if (gatitos[elegido].fallo && usables > 0) cambiarGatito(false);
    cambiar.setAttribute('aria-label', `Cambiar de gatito (ahora: ${gatitos[elegido].nombre})`);
  }

  function cambiarGatito(conSonido = true) {
    if (sorpresa.activa) return;
    for (let paso = 1; paso <= gatitos.length; paso++) {   // el siguiente que sí cargó
      const j = (elegido + paso) % gatitos.length;
      if (!gatitos[j].fallo) {
        elegido = j;
        break;
      }
    }
    sorpresa.cambiarImagen(gatitos[elegido].img);
    cambiar.setAttribute('aria-label', `Cambiar de gatito (ahora: ${gatitos[elegido].nombre})`);
    if (!conSonido) return;
    dibujarMiniatura();
    miniatura.classList.remove('salta');     // la miniatura da un saltito...
    void miniatura.offsetWidth;
    miniatura.classList.add('salta');
    plip(elegido);                           // ...y suena un «plip»
  }

  // «Plip» de burbuja hecho con Web Audio (sin archivo): un tono por gatito, para notar el cambio
  let audio = null;
  function plip(cual) {
    if (VOLUMEN_CAMBIO <= 0) return;
    const ContextoAudio = window.AudioContext || window.webkitAudioContext;
    if (!ContextoAudio) return;
    try {
      if (!audio) audio = new ContextoAudio();
      if (audio.state === 'suspended') audio.resume();
      const t0 = audio.currentTime + 0.01;
      const f = [1047, 784, 932, 698][cual % 4];          // do, sol, si bemol, fa
      const vol = audio.createGain();
      vol.gain.setValueAtTime(0.0001, t0);
      vol.gain.exponentialRampToValueAtTime(VOLUMEN_CAMBIO, t0 + 0.008);
      vol.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      vol.connect(audio.destination);
      for (const [multiplo, fuerza] of [[1, 1], [2, 0.25]]) {
        const o = audio.createOscillator();
        const g = audio.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f * multiplo * 0.7, t0);           // sube rapidito de tono
        o.frequency.exponentialRampToValueAtTime(f * multiplo, t0 + 0.045);
        g.gain.value = fuerza;
        o.connect(g).connect(vol);
        o.start(t0);
        o.stop(t0 + 0.22);
      }
    } catch (_) { /* sin sonido; la miniatura igual cambia */ }
  }

  /** Botón o ENTER: abre la sorpresa; si ya está abierta, la cierra. */
  function presionar() {
    if (sorpresa.activa) sorpresa.cerrar(t);
    else if (sorpresa.disponible && t >= escena.boton.aparece) {
      sorpresa.abrir(t);
      boton.blur();
      cambiar.blur();
    }
  }

  function alternarPausa() {
    pausa = !pausa;
    sorpresa.pausar(pausa);                  // la canción también se pausa
  }

  function repetir() {
    t = 0;
    sorpresa.reiniciar();
    escena.liberar();
    escena = new Escena(planta, ancho, alto);
    colocarBoton();
  }

  function pantallaCompleta() {
    const d = document, raiz = d.documentElement;
    const activa = d.fullscreenElement || d.webkitFullscreenElement;
    try {
      if (activa) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else (raiz.requestFullscreen || raiz.webkitRequestFullscreen).call(raiz);
    } catch (_) { /* el navegador no lo permite (iPhone) */ }
  }

  boton.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!sorpresa.activa) presionar();
  });
  cambiar.addEventListener('click', (ev) => {
    ev.stopPropagation();
    cambiarGatito();
    if (ev.detail > 0) cambiar.blur();       // con ratón o dedo: ENTER sigue abriendo la sorpresa
  });
  // Con la sorpresa abierta, un toque en cualquier lado la cierra
  let cancionPedida = false;
  window.addEventListener('pointerdown', (ev) => {
    ultimoMovimiento = performance.now();
    // El iPhone no descarga la canción hasta que tocan la pantalla: con el primer toque ya la
    // pide, para que al presionar el botón suene sin esperar
    if (!cancionPedida) {
      cancionPedida = true;
      if (cancion.readyState < 2 && cancion.networkState !== 2) cancion.load();
    }
    if (sorpresa.activa && ev.button === 0) presionar();
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;   // deja funcionar Ctrl+R, etc.
    // En el botón redondo (llegando con TAB), ENTER y ESPACIO cambian de gatito
    if (ev.target === cambiar && (ev.key === 'Enter' || ev.key === ' ')) return;
    switch (ev.key) {
      case ' ':
      case 'Spacebar':
        ev.preventDefault();
        if (!ev.repeat) alternarPausa();
        break;
      case 'Enter':
        ev.preventDefault();
        if (!ev.repeat) presionar();
        break;
      case 'r':
      case 'R':
        repetir();
        break;
      case 'f':
      case 'F':
        pantallaCompleta();
        break;
      default:
    }
  });
  window.addEventListener('resize', () => { reajustar = performance.now() + 150; });   // espera a que termine

  // Ratón: se esconde si no se mueve (mejor para grabar la pantalla)
  window.addEventListener('pointermove', () => { ultimoMovimiento = performance.now(); });

  ajustar();

  let ultimo = null;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    if (ultimo === null) ultimo = ahora;
    const dt = (ahora - ultimo) / 1000;
    if (dt < 1 / 75) return;                 // como mucho ~60 cuadros por segundo
    ultimo = ahora;

    if (reajustar !== null && ahora >= reajustar) {
      reajustar = null;
      ajustar();
    }
    const visible = ahora - ultimoMovimiento < 2500;
    if (visible !== ratonVisible) {
      ratonVisible = visible;
      document.body.classList.toggle('sin-raton', !visible);
    }

    if (!pausa) t += Math.min(dt, 0.1);
    const [tamano, oscuro] = sorpresa.estado(t);
    escena.dibujar(ctx, t, oscuro);
    actualizarBoton(sorpresa.disponible && !sorpresa.activa);
    sorpresa.dibujar(ctx, t, tamano, ancho, alto);
    if (lluvia) lluvia.dibujar(ctx, t, ancho, alto);   // encima del gatito
    if (!document.body.classList.contains('lista')) document.body.classList.add('lista');
  }
  requestAnimationFrame(cuadro);
}

iniciar().catch((e) => {
  console.error(e);
  avisar('Algo salió mal al preparar la tarjeta. Recarga la página.');
});
})();
