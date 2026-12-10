# Lirios · tarjeta de cumpleaños

Unos lirios en arte ASCII crecen y florecen sobre un fondo negro carbón. Después aparece
«Feliz Cumpleaños» con el nombre y un botón de vidrio, «Presiona aquí», que saca a un gatito
mientras suena una canción. El botón redondo de al lado cambia de gatito (muestra en miniatura
el que va a salir). Cuando termina la canción, llueven dibujitos de gatitos.

Hay dos versiones que se ven casi igual (en la web las flores van un poco más rápido y se
puede elegir el gatito):

- **Web** (`index.html`): funciona en el celular y en la computadora, y se publica gratis con GitHub Pages.
- **Python** (`lirios_ascii.py`): el programa original con pygame (`pip install pygame-ce`).

## Publicarla en GitHub Pages

1. Crea un repositorio nuevo en GitHub. En una cuenta gratuita debe ser **público**
   para usar Pages, así que cualquiera podrá ver los archivos del repositorio.
2. Sube estos archivos a la raíz del repositorio (no hace falta la carpeta `.venv`):

   | Archivo | Para qué |
   |---|---|
   | `index.html` | la página |
   | `tarjeta.js` | la animación |
   | `planta.js` | el análisis de la foto (letras y colores de cada flor) |
   | `gatito.png`, `gatito_gordito.png` | los gatitos de la sorpresa |
   | `happy_birthday_trompetas.wav` | la canción |
   | `lluvia/` (01.png a 14.png) | los dibujos que llueven al final |
   | `PlayfairDisplay[wght].ttf`, `DMSerifDisplay-Regular.ttf` | las fuentes |
   | `OFL.txt`, `OFL-DMSerifDisplay.txt` | las licencias de las fuentes |
   | `.nojekyll` | le dice a GitHub que sirva los archivos tal cual |

   Los demás (`lirios_ascii.py`, `exportar_web.py`, `lirios.png`, `README.md`,
   `.gitignore`) también pueden ir: la página no los usa, pero así queda todo junto.

   > En la página del repositorio: **Add file → Upload files**, arrastra los archivos y
   > presiona **Commit changes**. El archivo `.nojekyll` empieza con punto y el
   > explorador de Windows puede esconderlo; si no aparece, créalo en GitHub con
   > **Add file → Create new file**, nómbralo `.nojekyll` y déjalo vacío.

3. En el repositorio ve a **Settings → Pages**. En **Build and deployment** elige
   **Source: Deploy from a branch**, rama **main** y carpeta **/ (root)**, y presiona **Save**.
4. En uno o dos minutos la tarjeta queda en
   `https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`
   (el enlace también aparece en **Settings → Pages**).

## Probarla antes de subirla

Abre `index.html` con doble clic en Chrome o Edge. Si las fuentes no cargan (pasa en
Firefox con archivos locales), usa un servidor local desde esta carpeta:

```
python -m http.server
```

y abre <http://localhost:8000>.

Para ver un momento exacto: `index.html?t=12` empieza en el segundo 12, y
`index.html?t=12&pausa` se queda quieta ahí.

## Controles

- **Tocar o hacer clic en «Presiona aquí»** (o ENTER): sale el gatito con la canción. Otro toque lo cierra.
- **Botón redondo**: cambia de gatito, con un «plip» y la miniatura del que va a salir.
- **ESPACIO**: pausa.
- **R**: repetir desde el principio.
- **F**: pantalla completa (no disponible en iPhone).

## Cambiar cosas

- **Nombre, mensaje, colores, tiempos, tamaño del gatito...**: están al principio de
  `tarjeta.js`, con los mismos nombres que en `lirios_ascii.py` (`MENSAJE`, `COLOR_NOMBRE`,
  `T_TALLOS`, `TAMANO_GATITO`...). Por ejemplo, para otro nombre:
  `const MENSAJE = ['Feliz Cumpleaños', 'Otro nombre'];`
- **Título de la pestaña**: la etiqueta `<title>` de `index.html`.
- **Gatitos de la sorpresa**: la lista `GATITOS` en `tarjeta.js` (`[archivo, nombre]`; sale el
  primero si no se cambia). Con uno solo, el botón redondo no aparece. `VOLUMEN_CAMBIO = 0`
  quita el «plip».
- **Lluvia de gatitos**: para quitarla, pon `const LLUVIA_ACTIVA = false;` en `tarjeta.js`.
  Con `LLUVIA_AL_ABRIR = true` empieza en cuanto sale el gatito en lugar de al terminar la
  canción; `TAMANO_LLUVIA`, `LLUVIA_REPETICIONES` y `LLUVIA_CAIDA` cambian el tamaño, cuántos
  caen y qué tan lento. Los dibujos están en la carpeta `lluvia/`; si agregas más, numéralos
  seguido (15.png, 16.png...) y cambia el 14 de `LLUVIA_IMAGENES` por el total.
- **La foto o el análisis de la planta** (`COLUMNAS`, `ELEMENTOS`, `UMBRAL_FONDO`,
  `VIVEZA`, la `RAMPA` de caracteres...): cámbialos en `lirios_ascii.py` y vuelve a
  generar `planta.js` con

  ```
  python exportar_web.py
  ```

  Si cambias algo en `tarjeta.js` o `planta.js` y ya está publicada, sube el archivo de
  nuevo; GitHub Pages se actualiza solo en uno o dos minutos.

## Notas

- La canción empieza al tocar el botón: los navegadores no dejan reproducir sonido
  antes de que la persona toque la página.
- En iPhone la canción no se desvanece al cerrar: se detiene después de medio segundo,
  porque Safari no deja cambiar el volumen desde una página.
- Las fuentes Playfair Display y DM Serif Display son de Google Fonts, con licencia SIL
  Open Font License (`OFL.txt`, `OFL-DMSerifDisplay.txt`).
