// Escena de la portada: el esquiador y el yeti del juego bajando la pista. Se compila con esbuild a assets/hero3d.js
// (ver src/README.md). Sin dependencias en tiempo de ejecución: three.js va dentro del archivo compilado.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const SPEED = 13;          // unidades por segundo a las que "baja" la pista
const FAR_Z = -90, NEAR_Z = 14;
const rand = (a, b) => a + Math.random() * (b - a);

function softDot(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function startHero(canvas, opts = {}) {
  const base = opts.base || 'assets/models/';
  const xmas = !!opts.xmas;
  const still = !!opts.still;   // movimiento reducido: un solo fotograma
  const host = canvas.parentElement;
  let lane = 3.2, wide = false;   // ancho del carril; wide = pantalla ancha (texto a la izquierda)
  const center = 0;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const HORIZON = new THREE.Color(opts.horizon || '#cfe9ff');
  scene.fog = new THREE.Fog(HORIZON, 26, 88);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xa9cdf5, 2.1));
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.4);
  sun.position.set(6, 10, 7);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 1.5);   // de frente, para que se vean las caras
  fill.position.set(-2, 4, 12);
  scene.add(fill);

  // Todo el mundo va inclinado: la pista sube hacia el fondo y se nota que se baja hacia la cámara.
  const world = new THREE.Group();
  world.rotation.x = THREE.MathUtils.degToRad(7);
  scene.add(world);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: 0xf3f9ff, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  world.add(ground);

  // Montañas del fondo (no les afecta la niebla: son la silueta del horizonte).
  const mountains = new THREE.Group();
  const mMat = new THREE.MeshBasicMaterial({ color: 0xb4d8f8, fog: false });
  const mMat2 = new THREE.MeshBasicMaterial({ color: 0xc3e1fb, fog: false });
  const capMat = new THREE.MeshBasicMaterial({ color: 0xf6fbff, fog: false });
  [[-150, 30, 60], [-96, 42, 70], [-40, 34, 64], [22, 46, 76], [84, 36, 66], [140, 40, 70], [196, 30, 60], [-210, 34, 64]].forEach(([x, h, r], i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), i % 2 ? mMat : mMat2);
    m.position.set(x, h / 2 - 6, -230 - (i % 3) * 22);
    m.rotation.y = i * 0.7;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, h * 0.3, 7, 1), capMat);
    cap.position.y = h * 0.352;
    m.add(cap);
    mountains.add(m);
  });
  world.add(mountains);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const load = (name) => loader.loadAsync(base + name + '.glb');
  const names = ['skier', 'yeti', 'tree', xmas ? 'xmas_tree' : 'tree', xmas ? 'gift_box' : 'tree'];
  const [skierG, yetiG, treeG, tree2G, giftG] = await Promise.all(names.map(load));

  const shadowTex = softDot('rgba(40,80,150,0.42)', 'rgba(40,80,150,0)');
  const blob = (r) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r, r), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.02;
    return m;
  };

  // Personajes. Los modelos vienen "acostados" (Z arriba) y a escala de centímetros: se enderezan aquí.
  function actor(gltf, height, clip, refClip) {
    const root = new THREE.Group();
    const inner = gltf.scene;
    root.add(inner);
    inner.updateMatrixWorld(true);
    inner.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; } });
    const mixer = new THREE.AnimationMixer(inner);
    // La altura se mide de pie (clip de referencia) y luego se pone el clip que toca.
    const ref = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, refClip || clip));
    ref.play();
    mixer.update(0.3);
    inner.updateMatrixWorld(true);
    // Altura real medida con los huesos (la caja de una malla con esqueleto no sirve).
    const box = new THREE.Box3();
    const v = new THREE.Vector3();
    inner.traverse((o) => { if (o.isBone) { box.expandByPoint(o.getWorldPosition(v)); } });
    const size = box.getSize(new THREE.Vector3());
    const s = height / Math.max(size.y, 1e-6);
    inner.scale.multiplyScalar(s);
    inner.position.y -= box.min.y * s;
    ref.stop();
    const act = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, clip));
    act.play();
    world.add(root);
    return { root, inner, mixer, act, gltf };
  }
  const Q = new URLSearchParams(location.search);
  const skier = actor(skierG, 2.15, Q.get('clip') || 'ski_alt', 'wave');
  const yeti = actor(yetiG, 3.5, 'run', 'roar');
  // Igual que en el juego: el cuerpo algo echado atrás y los esquís son dos tablas aparte.
  const TILT = Q.has('tilt') ? parseFloat(Q.get('tilt')) : -0.35;
  const body = new THREE.Group();
  skier.root.remove(skier.inner);
  body.add(skier.inner);
  body.rotation.x = TILT;
  skier.root.add(body);
  // Los pies se pegan a los esquís en cada fotograma (el clip mueve la cadera arriba y abajo).
  const feet = [];
  skier.inner.traverse((o) => { if (o.isBone && /Toe|Foot/.test(o.name)) { feet.push(o); } });
  const fv = new THREE.Vector3();
  function groundSkier() {
    skier.root.updateMatrixWorld(true);
    let low = Infinity;
    for (const b of feet) { low = Math.min(low, skier.root.worldToLocal(b.getWorldPosition(fv)).y); }
    if (low !== Infinity) { body.position.y += 0.12 - low; }
  }
  const skiMat = new THREE.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.5 });
  for (const side of [-1, 1]) {
    const ski = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 1.8), skiMat);
    ski.position.set(side * 0.22, 0.04, 0.2);
    skier.root.add(ski);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.34), skiMat);
    tip.position.set(side * 0.22, 0.1, 1.22);
    tip.rotation.x = -0.42;
    skier.root.add(tip);
  }
  const skierShadow = blob(2.2), yetiShadow = blob(4.4);
  world.add(skierShadow, yetiShadow);

  // Árboles a los lados de la pista.
  const props = [];
  const fit = (obj, h) => {
    const b = new THREE.Box3().setFromObject(obj);
    const k = h / Math.max(b.max.y - b.min.y, 1e-6);
    obj.scale.multiplyScalar(k);
    obj.position.y -= b.min.y * k;
  };
  const placeTree = (p, z) => {
    const side = Math.random() < 0.5 ? -1 : 1;
    const near = Math.random() < 0.55;
    // En pantallas anchas el texto va a la izquierda: por ese lado los árboles quedan lejos.
    const clear = wide && side < 0;
    p.position.set(center + side * (near && !clear ? rand(lane + 2.4, lane + 7) : rand(lane + (clear ? 11 : 7), 36)), 0, z);
    p.rotation.y = rand(0, Math.PI * 2);
    const k = rand(0.8, 1.35);
    p.scale.setScalar(k);
  };
  for (let i = 0; i < 64; i++) {
    const src = (i % 4 === 0 ? tree2G : treeG).scene.clone(true);
    fit(src, 4.2);
    const p = new THREE.Group();
    p.add(src);
    placeTree(p, rand(FAR_Z, NEAR_Z));
    world.add(p);
    props.push(p);
  }

  // Regalos (en Navidad) que el esquiador va recogiendo.
  const gifts = [];
  if (xmas) {
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      const m = giftG.scene.clone(true);
      fit(m, 0.8);
      g.add(m);
      g.position.set(rand(-2, 2), 0.25, 6 - i * 18);
      g.userData.taken = 0;
      world.add(g);
      gifts.push(g);
    }
  }

  // Nieve que cae.
  const N = 700;
  const flakes = new Float32Array(N * 3);
  const BOX = { x: 34, y: 16, z: 40 };
  for (let i = 0; i < N; i++) {
    flakes[i * 3] = rand(-BOX.x / 2, BOX.x / 2);
    flakes[i * 3 + 1] = rand(0, BOX.y);
    flakes[i * 3 + 2] = rand(-BOX.z + 10, 10);
  }
  const flakeGeo = new THREE.BufferGeometry();
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakes, 3));
  const dotTex = softDot('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const snow = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.2, transparent: true, depthWrite: false, opacity: 0.95, fog: false }));
  snow.frustumCulled = false;
  scene.add(snow);

  // Nieve que levantan los esquís.
  const SN = 90;
  const spray = new Float32Array(SN * 3), sprayV = new Float32Array(SN * 3), sprayLife = new Float32Array(SN);
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(spray, 3));
  const sprayPts = new THREE.Points(sprayGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.42, transparent: true, depthWrite: false, opacity: 0.9, color: 0xffffff }));
  sprayPts.frustumCulled = false;
  world.add(sprayPts);
  let sprayNext = 0;

  // Control: el esquiador sigue al dedo o al ratón; si nadie toca, zigzaguea solo.
  let pointerX = 0, lastInput = -10, time = 0;
  const onMove = (e) => {
    const r = host.getBoundingClientRect();
    const cx = (e.touches ? e.touches[0].clientX : e.clientX);
    pointerX = THREE.MathUtils.clamp(((cx - r.left) / r.width) * 2 - 1, -1, 1);
    lastInput = time;
  };
  host.addEventListener('pointermove', onMove, { passive: true });
  host.addEventListener('touchmove', onMove, { passive: true });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) { return; }
    renderer.setSize(w, h, false);
    const a = w / h;
    camera.aspect = a;
    if (a < 0.8) {            // móvil en vertical: los personajes abajo, el texto arriba
      camera.fov = 50;
      camera.position.set(0, 4.3, 11.5);
      camera.lookAt(0, 3.6, -4);
      lane = 1.5;
      wide = false;
      camera.clearViewOffset();
    } else {
      camera.fov = 34;
      camera.position.set(0, 3.0, 12.5);
      camera.lookAt(0, 2.6, -4);
      lane = Math.min(2.6, 1.0 + a * 0.9);
      wide = a > 1.25 && w >= 900;
      // La imagen entera se desplaza a la derecha (sin deformar la perspectiva): el texto va a la izquierda.
      if (wide) { camera.setViewOffset(w, h, -w * 0.2, 0, w, h); } else { camera.clearViewOffset(); }
    }
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  let sx = center, svx = 0, yx = center + 0.8;
  for (const p of props) { placeTree(p, p.position.z); }
  function step(dt) {
    time += dt;
    const auto = time - lastInput > 2.5;
    const target = center + (auto ? Math.sin(time * 0.9) * 0.75 : pointerX) * lane;
    const prev = sx;
    sx += (target - sx) * Math.min(1, dt * 3.2);
    svx += ((sx - prev) / Math.max(dt, 1e-4) - svx) * Math.min(1, dt * 8);
    const lean = THREE.MathUtils.clamp(svx * 0.09, -0.45, 0.45);
    skier.root.position.x = sx;
    skier.root.rotation.z = -lean;
    skier.root.rotation.y = lean * 0.9;
    skierShadow.position.x = sx;
    skier.mixer.update(dt);
    groundSkier();

    yx += (center + (sx - center) * 0.8 + 0.9 - yx) * Math.min(1, dt * 1.4);
    const yz = -5.2 + Math.sin(time * 0.6) * 1.1;
    yeti.root.position.set(yx, 0, yz);
    yeti.root.rotation.y = (sx - yx) * 0.08;
    yetiShadow.position.set(yx, 0.02, yz);
    yeti.mixer.update(dt);

    const dz = SPEED * dt;
    for (const p of props) {
      p.position.z -= dz;
      if (p.position.z < FAR_Z) { placeTree(p, NEAR_Z + rand(0, 6)); }
    }
    for (const g of gifts) {
      g.position.z -= dz;
      g.rotation.y += dt * 2.2;
      g.position.y = 0.25 + Math.sin(time * 3 + g.position.x) * 0.12;
      if (!g.userData.taken && Math.abs(g.position.z) < 0.7 && Math.abs(g.position.x - sx) < 1.1) { g.userData.taken = 1; }
      if (g.userData.taken) {
        g.userData.taken += dt * 5;
        g.scale.setScalar(Math.max(0, 1.4 - (g.userData.taken - 1) * 1.4));
        g.position.y += dt * 4;
      }
      if (g.position.z < -70) {
        g.position.set(center + rand(-lane, lane), 0.25, 7 + rand(0, 2));
        g.scale.setScalar(1);
        g.userData.taken = 0;
      }
    }

    for (let i = 0; i < N; i++) {
      flakes[i * 3] += Math.sin(time + i) * dt * 0.4;
      flakes[i * 3 + 1] -= dt * (1.6 + (i % 5) * 0.35);
      flakes[i * 3 + 2] -= dt * 3.2;
      if (flakes[i * 3 + 1] < 0) { flakes[i * 3 + 1] = BOX.y; }
      if (flakes[i * 3 + 2] < -BOX.z + 10) { flakes[i * 3 + 2] = 10; }
    }
    flakeGeo.attributes.position.needsUpdate = true;

    for (let k = 0; k < 2; k++) {
      const i = sprayNext = (sprayNext + 1) % SN;
      spray[i * 3] = sx + rand(-0.35, 0.35);
      spray[i * 3 + 1] = 0.08;
      spray[i * 3 + 2] = rand(-0.5, 0);
      sprayV[i * 3] = rand(-1.2, 1.2) - svx * 0.15;
      sprayV[i * 3 + 1] = rand(1.2, 3.2);
      sprayV[i * 3 + 2] = -SPEED * rand(0.35, 0.6);
      sprayLife[i] = 1;
    }
    for (let i = 0; i < SN; i++) {
      if (sprayLife[i] <= 0) { continue; }
      sprayLife[i] -= dt * 1.6;
      sprayV[i * 3 + 1] -= dt * 7;
      spray[i * 3] += sprayV[i * 3] * dt;
      spray[i * 3 + 1] = Math.max(0.03, spray[i * 3 + 1] + sprayV[i * 3 + 1] * dt);
      spray[i * 3 + 2] += sprayV[i * 3 + 2] * dt;
      if (sprayLife[i] <= 0) { spray[i * 3 + 1] = -50; }
    }
    sprayGeo.attributes.position.needsUpdate = true;
  }

  let running = false, visible = true, last = 0;
  function frame(now) {
    if (!running) { return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    step(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  const setRunning = () => {
    const want = visible && !document.hidden && !still;
    if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!want) { running = false; }
  };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; setRunning(); }).observe(host);
  document.addEventListener('visibilitychange', setRunning);

  for (let i = 0; i < 40; i++) { step(1 / 30); }   // arranca ya "en marcha"
  renderer.render(scene, camera);
  setRunning();
  return true;
}
