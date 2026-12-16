// Calculadora de powers: precios y grupos (épicos, colecciones, everypower…) con los datos de xatblog.
// La usan la página "Calculadora de powers" y el widget del xatframe.

export const API_PRICES = 'https://api.xatblog.net/prices';
export const X2D = 13.5; // 13,5 xats = 1 día (cambio de xat)

const cats = p => Array.isArray(p.categories) ? p.categories : Object.keys(p.categories || {}).filter(k => p.categories[k]);
export const has = (p, c) => cats(p).includes(c);
// las colecciones "supers" son el premio por completar una colección: no se compran
export const buyable = p => p && p.name && p.type !== 'supers';

// Precio de un power: fairtrade si hay; si no, el de la tienda (en xats o en días); si no, sin precio.
export function priceOf(p) {
  const fmin = +p.fairtrade_min_xats || 0, fmax = +p.fairtrade_max_xats || 0;
  if (fmax > 0) {
    const dmin = +p.fairtrade_min_days || Math.round(fmin / X2D), dmax = +p.fairtrade_max_days || Math.round(fmax / X2D);
    return { min: fmin, max: fmax, dmin, dmax, src: 'ft' };
  }
  const m = /^\s*([\d.,]+)\s*(xats?|days?|d[ií]as?)\b/i.exec(p.store_price || '');
  if (m) {
    const v = +m[1].replace(/[.,]/g, '');
    const inDays = /^d/i.test(m[2]);
    const x = inDays ? Math.round(v * X2D) : v, d = inDays ? v : Math.round(v / X2D);
    return { min: x, max: x, dmin: d, dmax: d, src: 'store' };
  }
  return null;
}

// Grupos que se pueden sumar o quitar. members() recibe la lista completa de powers.
export function groups(all) {
  const list = all.filter(buyable);
  const collections = [...new Set(list.map(p => p.type).filter(t => /^super/.test(t)))].sort();
  const G = [
    { k: 'everypower', es: 'Everypower', en: 'Everypower', members: () => list },
    { k: 'epicos', es: 'Épicos', en: 'Epics', members: () => list.filter(p => has(p, 'is_epic')) },
    { k: 'colecciones', es: 'Todas las colecciones', en: 'All collections', members: () => list.filter(p => /^super/.test(p.type)) },
    { k: 'limitados', es: 'Limitados', en: 'Limited', members: () => list.filter(p => has(p, 'is_limited')) },
    { k: 'grupo', es: 'Powers de grupo', en: 'Group powers', members: () => list.filter(p => has(p, 'is_group')) },
    { k: 'hugs', es: 'Hugs', en: 'Hugs', members: () => list.filter(p => has(p, 'is_hug')) },
    { k: 'juegos', es: 'Juegos', en: 'Games', members: () => list.filter(p => has(p, 'is_game')) },
    { k: 'nuevos', es: 'Los nuevos', en: 'New ones', members: () => list.filter(p => has(p, 'is_new')) },
  ];
  for (const t of collections) G.push({ k: 'col:' + t, es: t, en: t, col: true, members: () => list.filter(p => p.type === t) });
  return G;
}

// Suma de una selección (ids)
export function total(all, ids) {
  const byId = new Map(all.map(p => [String(p.id), p]));
  const out = { n: 0, min: 0, max: 0, dmin: 0, dmax: 0, store: [], none: [] };
  for (const id of ids) {
    const p = byId.get(String(id)); if (!p) continue;
    out.n++;
    const pr = priceOf(p);
    if (!pr) { out.none.push(p.name); continue; }
    out.min += pr.min; out.max += pr.max; out.dmin += pr.dmin; out.dmax += pr.dmax;
    if (pr.src === 'store') out.store.push(p.name);
  }
  return out;
}

// Busca un power por nombre: exacto, empieza con, contiene
export function find(all, q, limit = 8) {
  q = String(q || '').trim().toLowerCase().replace(/[()]/g, '');
  if (!q) return [];
  const list = all.filter(buyable), n = p => p.name.toLowerCase();
  const a = list.filter(p => n(p) === q), b = list.filter(p => n(p) !== q && n(p).startsWith(q)), c = list.filter(p => !n(p).startsWith(q) && n(p).includes(q));
  return [...a, ...b, ...c].slice(0, limit);
}
