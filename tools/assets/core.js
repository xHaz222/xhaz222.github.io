// xHaz Tools — núcleo compartido (idioma, navegación, copiar, descargas, GIF)
const Q = new URLSearchParams(location.search);
export const EN = Q.get('lang') ? Q.get('lang') === 'en' : !/^es\b/i.test(navigator.language || 'es');
export const L = (es, en) => (EN ? en : es);
document.documentElement.lang = EN ? 'en' : 'es';

const ROOT = new URL('../', import.meta.url).href; // .../tools/

// how: los 3 pasos que se muestran debajo del título de cada herramienta
export const TOOLS = [
  { g: ['Crear', 'Create'], items: [
    { id: 'fondos', es: 'Fondos animados', en: 'Animated backgrounds', ready: true,
      how: [['Elige dónde va', 'Pick where it goes'], ['Elige un estilo y colores', 'Pick a style and colors'], ['Descarga PNG o GIF', 'Download PNG or GIF']] },
    { id: 'disenos', es: 'Fondos con título', en: 'Backgrounds with a title', ready: true,
      how: [['Elige escena', 'Pick a scene'], ['Escribe tu título', 'Type your title'], ['Descarga y súbelo', 'Download and upload it']] },
    { id: 'texto', es: 'Texto animado 2D/3D', en: '2D/3D animated text', ready: true,
      how: [['Escribe tu nombre', 'Type your name'], ['Elige un movimiento', 'Pick a motion'], ['Crea el GIF', 'Make the GIF']] },
    { id: 'avatar', es: 'Avatar con forma y marco', en: 'Avatar with shape and frame', ready: true,
      how: [['Sube tu foto', 'Upload your photo'], ['Elige forma y marco', 'Pick shape and frame'], ['Descarga', 'Download']] },
  ] },
  { g: ['Tu perfil', 'Your profile'], items: [
    { id: 'space', es: 'Generador de xatspace', en: 'xatspace generator', ready: true,
      how: [['Elige un look', 'Pick a look'], ['Pon tus datos, fotos y música', 'Add your info, photos and music'], ['Copia el link', 'Copy the link']] },
    { id: 'nombre', es: 'Nombre y status', en: 'Name and status', ready: true,
      how: [['Escribe tu nombre', 'Type your name'], ['Elige el efecto', 'Pick the effect'], ['Copia el código', 'Copy the code']] },
    { id: 'letras', es: 'Letras para nick', en: 'Letters for your nick', ready: true,
      how: [['Escribe tu nick', 'Type your nick'], ['Toca un estilo', 'Tap a style'], ['Pégalo en xat', 'Paste it on xat']] },
    { id: 'pawns', es: 'Pawns, hats y smileys', en: 'Pawns, hats and smileys', ready: true,
      how: [['Busca un pawn o hat', 'Find a pawn or hat'], ['Pruébalo con tu nombre', 'Try it with your name'], ['Copia el código', 'Copy the code']] },
    { id: 'combos', es: 'Smileys combinados', en: 'Combined smileys', ready: true,
      how: [['Busca o toca uno', 'Search or tap one'], ['Mira qué powers usa', 'See which powers it uses'], ['Copia el código', 'Copy the code']] },
  ] },
  { g: ['Tu sala', 'Your room'], items: [
    { id: 'widgets', es: 'Widgets para tu sala', en: 'Widgets for your room', ready: true,
      how: [['Elige tus widgets', 'Pick your widgets'], ['Ponle tu nombre, radio y color', 'Add your name, radio and color'], ['Pega el link en xatframe', 'Paste the link in xatframe']] },
    { id: 'juegos', es: 'Juegos para eventos', en: 'Games for events', ready: true,
      how: [['Ponle nombre a tu evento', 'Name your event'], ['Comparte el link en tu sala', 'Share the link in your room'], ['Jueguen y miren el ranking', 'Play and watch the ranking']] },
    { id: 'outer', es: 'Outer con nieve', en: 'Outer with snow', ready: true },
    { id: 'repros', es: 'Repros para tu sala', en: 'Players for your room', ready: true,
      how: [['Pega el link de tu radio', 'Paste your radio link'], ['Elige un diseño', 'Pick a design'], ['Descarga el archivo', 'Download the file']] },
    { id: 'radio', es: 'Radio gratis', en: 'Free radio', ready: true },
    { id: 'count', es: 'Cuenta regresiva', en: 'Countdown', ready: true,
      how: [['Elige la fecha', 'Pick the date'], ['Elige días, horas o minutos', 'Pick days, hours or minutes'], ['Copia el código', 'Copy the code']] },
    { href: '../frames/', es: 'Colección de xatframes', en: 'xatframes collection', ready: true },
  ] },
  { g: ['Powers y ayuda', 'Powers and help'], items: [
    { id: 'precios', es: 'Precios fairtrade', en: 'Fairtrade prices', ready: true },
    { id: 'trade', href: 'precios/?tab=trade', es: 'Trade justo', en: 'Fair trade', ready: true },
    { id: 'calculadora', es: 'Calculadora de powers', en: 'Power calculator', ready: true,
      how: [['Suma powers o grupos', 'Add powers or groups'], ['Quita lo que no quieras', 'Remove what you don\'t want'], ['Copia el resumen', 'Copy the summary']] },
    { id: 'tickets', es: 'Guía de tickets', en: 'Ticket guide', ready: true },
    { id: 'arcade', es: 'Arcade', en: 'Arcade', ready: true },
  ] },
];

const PLANET = `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="xhzPlanet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fa2ff"/><stop offset="1" stop-color="#3f4fd8"/></linearGradient></defs><circle cx="15" cy="15" r="8.5" fill="url(#xhzPlanet)"/><ellipse cx="15" cy="16" rx="14" ry="4.2" fill="none" stroke="#ffb48f" stroke-width="1.6" transform="rotate(-18 15 15)"/><path d="M6.6 13.2a8.5 8.5 0 0 1 16.8 0" fill="url(#xhzPlanet)"/></svg>`;

function withLang(href) {
  if (!Q.get('lang')) return href;
  return href + (href.includes('?') ? '&' : '?') + 'lang=' + Q.get('lang');
}

export function shell(current) {
  const top = document.querySelector('header.top');
  if (top) {
    const nav = TOOLS.map(sec => {
      const here = sec.items.some(t => t.id === current);
      const links = sec.items.filter(t => t.ready).map(t => {
        const href = t.href ? ROOT + t.href : ROOT + t.id + '/';
        const cur = t.id === current ? ' aria-current="page"' : '';
        return t.ready
          ? `<a href="${withLang(href)}"${cur}><span class="dot"></span>${L(t.es, t.en)}</a>`
          : `<a class="soon" aria-disabled="true" tabindex="-1"><span class="dot"></span>${L(t.es, t.en)}<small>${L('pronto', 'soon')}</small></a>`;
      }).join('');
      return `<details class="menu${here ? ' here' : ''}"><summary>${L(...sec.g)}</summary><div class="drop">${links}</div></details>`;
    }).join('');
    const path = location.pathname;
    top.innerHTML = `<div class="top-in"><a class="brand" href="${withLang(ROOT)}">${PLANET}<b>xHaz <span>Tools</span></b></a>
      <nav class="nav" aria-label="${L('Herramientas', 'Tools')}">${nav}</nav>
      <div class="lang"><a href="${path}?lang=es" class="${EN ? '' : 'on'}">ES</a><a href="${path}?lang=en" class="${EN ? 'on' : ''}">EN</a></div></div>`;
    // un menú abierto a la vez; cerrar al hacer clic fuera
    const menus = [...top.querySelectorAll('details.menu')];
    menus.forEach(m => m.addEventListener('toggle', () => { if (m.open) menus.forEach(o => o !== m && (o.open = false)); }));
    document.addEventListener('click', e => { if (!e.target.closest('details.menu')) menus.forEach(m => (m.open = false)); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') menus.forEach(m => (m.open = false)); });
  }
  const foot = document.querySelector('footer.foot');
  if (foot) foot.innerHTML = `<span>${L('Hecho por xHaz para la comunidad de xat. No es una página oficial de xat.', 'Made by xHaz for the xat community. Not an official xat page.')}</span><span>${L('Sin cookies ni registro. Todo se crea en tu navegador.', 'No cookies, no sign-up. Everything is made in your browser.')}</span>`;
  steps(current);
  advanced();
  translate(document);
  if (!document.querySelector('.toast')) document.body.insertAdjacentHTML('beforeend', '<div class="toast" role="status" aria-live="polite"></div>');
}

// Tres pasos cortos debajo del título, para saber qué hacer sin leer todo
function steps(current) {
  const t = TOOLS.flatMap(sec => sec.items).find(x => x.id === current);
  const head = document.querySelector('main .head');
  if (!t?.how || !head || head.querySelector('.how')) return;
  head.insertAdjacentHTML('beforeend', `<ol class="how">${t.how.map(([es, en]) => `<li>${L(es, en)}</li>`).join('')}</ol>`);
}

// Lo básico queda a la vista; los grupos marcados con data-adv se juntan en "Más opciones"
function advanced() {
  const box = document.querySelector('aside.controls');
  const extra = box ? [...box.querySelectorAll('[data-adv]')] : [];
  if (!extra.length) return;
  const d = document.createElement('details');
  d.className = 'adv';
  d.innerHTML = `<summary>${L('Más opciones', 'More options')}<small>${L('colores, ajustes finos y extras', 'colors, fine-tuning and extras')}</small></summary>`;
  if (box.dataset.advHint) d.querySelector('small').textContent = L(box.dataset.advHint, box.dataset.advHintEn || box.dataset.advHint);
  const inner = document.createElement('div'); inner.className = 'adv-in';
  extra.forEach(el => inner.appendChild(el));
  d.appendChild(inner);
  const last = box.querySelector('[data-keep-last]');
  last ? box.insertBefore(d, last) : box.appendChild(d);
}

// Muestra solo los destacados de una lista larga de chips; el resto con "Ver todos"
export function foldChips(box, featured, label = ['Ver todos', 'See all']) {
  if (!box) return;
  const chips = [...box.querySelectorAll('.chip')];
  const keep = new Set(featured);
  chips.filter(c => keep.has(c.dataset.s)).sort((a, b) => featured.indexOf(a.dataset.s) - featured.indexOf(b.dataset.s)).reverse().forEach(c => box.prepend(c));
  chips.forEach(c => c.classList.toggle('extra', !keep.has(c.dataset.s)));
  const extra = chips.length - keep.size;
  if (extra <= 0) return;
  box.classList.add('fold');
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'foldbtn'; btn.setAttribute('aria-expanded', 'false');
  const txt = () => (box.classList.contains('open') ? L('Ver menos', 'See fewer') : `${L(...label)} (${chips.length})`);
  btn.textContent = txt();
  btn.onclick = () => { box.classList.toggle('open'); btn.setAttribute('aria-expanded', box.classList.contains('open')); btn.textContent = txt(); };
  box.after(btn);
}

// Textos estáticos: el HTML trae español; data-en tiene el inglés
export function translate(root) {
  if (!EN) return;
  root.querySelectorAll('[data-en]').forEach(el => { el.textContent = el.dataset.en; });
  root.querySelectorAll('[data-en-ph]').forEach(el => { el.placeholder = el.dataset.enPh; });
  root.querySelectorAll('[data-en-title]').forEach(el => { el.title = el.dataset.enTitle; });
}

let toastT;
export function toast(msg) {
  const t = document.querySelector('.toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 1600);
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  toast(L('Copiado', 'Copied'));
}

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export const fmtBytes = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

// Exporta un GIF en bucle perfecto: render(ctx, fase 0..1, w, h)
export async function makeGIF({ w, h, frames, fps, render, onProgress, transparent = null }) {
  const { GIFEncoder, quantize, applyPalette } = await import('./gifenc.esm.js');
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const gif = GIFEncoder();
  const delay = Math.round(1000 / fps);
  for (let i = 0; i < frames; i++) {
    ctx.clearRect(0, 0, w, h);
    render(ctx, i / frames, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    let palette, index, opts = { delay, repeat: 0 };
    if (transparent) {
      palette = quantize(data, 256, { format: 'rgba4444', oneBitAlpha: true, clearAlpha: true, clearAlphaThreshold: 100 });
      index = applyPalette(data, palette, 'rgba4444');
      const ti = palette.findIndex(c => c[3] === 0);
      if (ti >= 0) { opts.transparent = true; opts.transparentIndex = ti; }
    } else {
      palette = quantize(data, 256);
      index = applyPalette(data, palette);
    }
    gif.writeFrame(index, w, h, { palette, ...opts });
    onProgress && onProgress((i + 1) / frames);
    if (i % 2 === 1) await new Promise(r => setTimeout(r, 0)); // no congelar la página
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}

export function canvasPNG(cv) {
  return new Promise(r => cv.toBlob(r, 'image/png'));
}

// Botones de copiar: <button data-copy="#id">
document.addEventListener('click', e => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  const src = document.querySelector(b.dataset.copy);
  if (src) copy(src.textContent);
});
