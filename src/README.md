# Escena 3D de la portada

`hero3d.js` es el código fuente de la escena de la portada. Se compila a `assets/hero3d.js` (con three.js dentro):

    npm i three esbuild
    npx esbuild src/hero3d.js --bundle --minify --format=esm --alias:three/addons=./node_modules/three/examples/jsm --outfile=assets/hero3d.js

Los modelos de `assets/models/` son los del juego, comprimidos con gltf-transform (meshopt + webp).
