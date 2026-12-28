# Portada (versión 2)

`index.html` y `en/index.html` usan `assets/home.css`, `assets/home.js` y los medios de `assets/v2/`. Las páginas legales y `reto.html` usan `home.css` y encima `assets/pages.css`. `site.css` ya no lo usa ninguna página.
El juego abre `terminos.html`, `privacidad.html` y `reto.html`: esas direcciones no pueden cambiar.
Los clips y las zonas salen de las tomas sin texto de la campaña (`promo/campana-v2/grabar.mjs` y `fotos.mjs`, en el repo del juego). `jugar/es.html` y `jugar/en.html` son el jugable de un solo archivo que genera `prototipo-v2/build-anuncio.mjs`.
La escena 3D de abajo, `assets/models/`, `assets/chars/` y las capturas `v18-*` ya no se usan en la portada.

# Escena 3D de la portada

`hero3d.js` es el código fuente de la escena de la portada. Se compila a `assets/hero3d.js` (con three.js dentro):

    npm i three esbuild
    npx esbuild src/hero3d.js --bundle --minify --format=esm --alias:three/addons=./node_modules/three/examples/jsm --outfile=assets/hero3d.js

Los modelos de `assets/models/` son los del juego, comprimidos con gltf-transform (meshopt + webp).
