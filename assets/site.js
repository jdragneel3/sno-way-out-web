// Sno-Way Out - comportamiento compartido de la web. Sin dependencias; la escena 3D se carga aparte y solo en la portada.
const root = document.documentElement;
root.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cabecera: fondo al bajar.
const top = document.querySelector('.top-float');
if (top) {
  const onScroll = () => top.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// Aparición al hacer scroll.
const rv = document.querySelectorAll('.rv');
if (rv.length && 'IntersectionObserver' in window && !reduce) {
  const io = new IntersectionObserver((es) => {
    for (const e of es) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }
  }, { rootMargin: '0px 0px -8% 0px' });
  rv.forEach((el) => io.observe(el));
} else {
  rv.forEach((el) => el.classList.add('in'));
}

// Brillo que sigue al cursor en las tarjetas.
document.querySelectorAll('.card').forEach((c) => {
  c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
});

// Campaña de Navidad: hasta el 31 de diciembre (hora del visitante).
const now = new Date();
const xmas = now.getMonth() === 11 && now.getDate() >= 10;
const season = document.querySelector('.season');
if (season && !xmas) { season.hidden = true; }

// Escena 3D de la portada. Si no hay WebGL o falla, queda la ilustración.
const hero = document.querySelector('.hero');
const canvas = hero && hero.querySelector('canvas');
if (canvas) {
  const fail = () => hero.classList.add('no3d');
  let gl = null;
  try { gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'); } catch (e) {}
  if (!gl) {
    fail();
  } else {
    import('./hero3d.js')
      .then((m) => m.startHero(canvas, { base: new URL('./models/', import.meta.url).href, xmas, still: reduce }))
      .then(() => hero.classList.add('ready'))
      .catch((e) => { console.warn(e); fail(); });
  }
}
