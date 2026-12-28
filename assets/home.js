// Portada de Sno-Way Out: nieve, videos que solo corren a la vista, zonas, evento de Navidad y jugable. Sin dependencias.
const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const head = $('.head');
const onScroll = () => head.classList.toggle('on', scrollY > 60);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Evento de Navidad: del 10 de diciembre al 6 de enero, como en el juego (hora del visitante).
const now = new Date(), day = (now.getMonth() + 1) * 100 + now.getDate();
if (day > 106 && day < 1210) document.querySelectorAll('.season, .xmas').forEach((e) => { e.hidden = true; });

// Videos: se cargan y corren solo mientras se ven. Con "movimiento reducido" quedan quietos y con controles.
const vids = document.querySelectorAll('video');
if (reduce) {
  vids.forEach((v) => { if (v.closest('.clip')) v.controls = true; });
} else {
  const see = new IntersectionObserver((es) => {
    for (const e of es) { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }
  }, { threshold: .25 });
  vids.forEach((v) => see.observe(v));
}

// Nieve de la portada.
const cv = $('.hero canvas');
if (!reduce) {
  const c = cv.getContext('2d');
  let w, h, on = true, last = 0;
  const flakes = Array.from({ length: innerWidth < 700 ? 45 : 90 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 3.4, p: Math.random() * 7 }));
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); };
  const draw = (t) => {
    if (!on) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath();
    for (const f of flakes) {
      f.y += dt * (.03 + f.r * .02); f.x += dt * (.012 + Math.sin(t / 1400 + f.p) * .012);
      if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } if (f.x > 1.02) f.x = -.02;
      c.moveTo(f.x * w + f.r, f.y * h); c.arc(f.x * w, f.y * h, f.r, 0, 7);
    }
    c.fill(); requestAnimationFrame(draw);
  };
  size(); addEventListener('resize', size);
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(draw); }).observe(cv);
  requestAnimationFrame(draw);
}

// Zonas: flechas para quien no puede deslizar.
const strip = $('.strip');
document.querySelectorAll('.arrows button').forEach((b) => b.addEventListener('click', () => {
  strip.scrollBy({ left: +b.dataset.d * (strip.firstElementChild.offsetWidth + 18), behavior: reduce ? 'auto' : 'smooth' });
}));

// Jugable: pesa unos MB, así que se descarga solo al tocar Jugar. En el teléfono ocupa toda la pantalla.
const phone = $('.phone'), screen_ = $('.screen'), start = $('#jugar');
let frame = null;
function stop() {
  if (!frame) return;
  frame.remove(); frame = null;
  phone.classList.remove('full'); document.body.classList.remove('jugando');
  start.hidden = false; start.focus({ preventScroll: true });
}
start.addEventListener('click', () => {
  frame = document.createElement('iframe');
  frame.src = start.dataset.src; frame.title = start.dataset.title; frame.allow = 'autoplay';
  frame.addEventListener('load', () => frame && frame.contentWindow.focus());
  screen_.append(frame); start.hidden = true;
  phone.classList.add('full');
  if (getComputedStyle(phone).position === 'fixed') {
    document.body.classList.add('jugando');
    try { history.pushState({ juego: 1 }, ''); } catch (e) {}   // el botón Atrás cierra el juego, no la página
  }
});
$('.close').addEventListener('click', () => { if (history.state && history.state.juego) history.back(); else stop(); });
addEventListener('popstate', stop);
addEventListener('keydown', (e) => { if (e.key === 'Escape') stop(); });
