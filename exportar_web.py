#!/usr/bin/env python3
"""
Genera «planta.js» para la versión web de la tarjeta (index.html).

Usa el mismo análisis de lirios_ascii.py (qué carácter y color va en cada celda, qué
celdas son de cada flor y en qué orden crece la planta) y lo guarda como datos, así la
página no tiene que analizar la foto y se ve igual que el programa de Python.

Solo hace falta volver a correrlo si cambias la foto o algún ajuste del análisis en
lirios_ascii.py (COLUMNAS, ELEMENTOS, UMBRAL_FONDO, BRILLO_*, VIVEZA, RAMPA...). Los
tiempos, el mensaje, los colores del texto y lo demás se cambian directo en tarjeta.js.

Uso:   python exportar_web.py                (usa lirios.png)
       python exportar_web.py mi_foto.png
"""

import json
import os
import sys

import lirios_ascii as L

SALIDA = "planta.js"


def redondear(x, decimales=4):
    return round(float(x), decimales)


def main():
    ruta = L.buscar_foto()
    try:
        foto = L.cargar_foto(ruta)
    except (OSError, L.pygame.error) as error:
        sys.exit(f"No pude abrir la foto «{ruta}»: {error}")
    planta = L.Planta(foto)

    # Los momentos se guardan como fracción de T_TALLOS (0 = raíz, 1 = lo más lejano):
    # así los tiempos se pueden ajustar en tarjeta.js sin volver a correr este script.
    datos = {
        "columnas": planta.cols,
        "filas": planta.filas,
        "proporcion": L.PROPORCION,
        # x, y, carácter, r, g, b, distancia a la raíz (0-1)
        "tallos": [[x, y, c, *color, redondear(momento / L.T_TALLOS, 5)]
                   for x, y, c, color, momento in planta.tallos],
        "elementos": [
            {
                "nombre": e["nombre"],
                "abre": e["abre"],
                "adelanto": e["adelanto"],
                "base": [redondear(v) for v in e["base"]],
                "eje": redondear(e["eje"], 5),
                "sale": redondear(e["sale"] / L.T_TALLOS, 5),
                # x, y, carácter, r, g, b, distancia a la base, ángulo respecto al eje, azar
                "chars": [[x, y, c, *color, redondear(r), redondear(fi, 5), redondear(azar)]
                          for x, y, c, color, r, fi, azar, _ in e["chars"]],
            }
            for e in planta.elementos
        ],
    }

    texto = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
    ruta_salida = os.path.join(os.path.dirname(os.path.abspath(__file__)), SALIDA)
    with open(ruta_salida, "w", encoding="utf-8") as archivo:
        archivo.write("// Generado por exportar_web.py a partir de la foto. No lo edites a mano.\n")
        archivo.write(f"window.PLANTA = {texto};\n")
    flores = sum(len(e["chars"]) for e in datos["elementos"])
    print(f"Listo: {SALIDA}  ({planta.cols}×{planta.filas} celdas, "
          f"{len(datos['tallos'])} de tallos y hojas, {flores} de flores, "
          f"{os.path.getsize(ruta_salida) // 1024} KB)")


if __name__ == "__main__":
    main()
