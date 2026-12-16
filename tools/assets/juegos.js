// Juegos de xHaz Tools con ranking por usuario de xat (sin contraseña, sin cookies).
// Los usan el frame de widgets (frames/widgets) y la página de juegos (tools/juegos).
// El ranking vive en un Worker de Cloudflare con una base D1: se guarda el mejor puntaje de cada usuario por juego.

export const RANKING_URL = 'https://xhaz-ranking.zaratemateo-96.workers.dev';
export const GAMES = ['memoria', 'adivina', 'reflejos', 'simon'];
// nombre de sala o evento → clave del ranking ("xat.com/Mi Sala" → "mi-sala")
export const slug = v => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(https?:\/\/)?(www\.)?xat\.com\//, '').replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/* ctx: { S, L, esc, J, toast, strip, smStrip, each(k, fn), shown() → juegos en pantalla, scope, base, on, top }
   S guarda los datos compartidos: allPrices (precios de xatblog) y memSm (smileys para la memoria). */
export function crearJuegos(ctx) {
  const { S, L, esc, J, toast, strip, smStrip } = ctx;
  const each = (k, fn) => ctx.each(k, fn);
  const WIDGETS = {};

  WIDGETS.memoria = {
    render(el) {
      el.classList.add('mm');
      el.innerHTML = `<div class="pad"><div class="mm-top"><span class="lab">${L('Memoria de smileys', 'Smiley memory')}</span><span class="n" id="mmN"></span></div><div class="mm-grid" id="mmG"></div></div>`;
      el.querySelector('#mmG').onclick = e => this.flip(el, e.target.closest('.mm-c'));
      this.deal(el);
    },
    deal(el) {
      const base = (S.memSm && S.memSm.length >= 6 ? S.memSm : ['smile', 'biggrin', 'wink', 'cool', 'tongue', 'mad', 'crying', 'confused', 'redface', 'eek']).slice();
      for (let i = base.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [base[i], base[k]] = [base[k], base[i]]; }
      const pick = base.slice(0, 6), deck = [...pick, ...pick];
      for (let i = deck.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [deck[i], deck[k]] = [deck[k], deck[i]]; }
      const g = el.querySelector('#mmG'), narrow = el.clientWidth < el.clientHeight * .8;
      g.style.setProperty('--mc', narrow ? 3 : 4); g.style.setProperty('--mr', narrow ? 4 : 3);
      g.innerHTML = deck.map((s, i) => `<button class="mm-c" data-s="${esc(s)}" aria-label="${L('Carta', 'Card')} ${i + 1}"><div><span class="b"></span><span class="f"><i class="strip"></i></span></div></button>`).join('');
      el.classList.remove('over');
      this.st = { open: [], moves: 0, done: 0, lock: false, t0: 0 };
      this.count(el);
    },
    count(el) { const n = this.st.moves; el.querySelector('#mmN').textContent = `${n} ${n === 1 ? L('jugada', 'move') : L('jugadas', 'moves')}`; },
    flip(el, c) {
      const st = this.st;
      if (!c || st.lock || c.classList.contains('up') || c.classList.contains('ok')) return;
      c.classList.add('up');
      if (!st.t0) st.t0 = Date.now();
      const face = c.querySelector('.strip');
      if (!face.style.backgroundImage) strip(face, smStrip(c.dataset.s), Math.round(c.clientHeight * .78) || 40);
      st.open.push(c);
      if (st.open.length < 2) return;
      st.moves++; this.count(el);
      const [a, b] = st.open; st.open = [];
      if (a.dataset.s === b.dataset.s) {
        a.classList.add('ok'); b.classList.add('ok'); st.done++;
        if (st.done === 6) {
          const secs = Math.round((Date.now() - st.t0) / 1000), pts = Math.max(10, 1000 - st.moves * 25 - secs * 3);
          setTimeout(() => gameOver(el, 'memoria', { title: L(`¡Listo en ${st.moves} jugadas!`, `Done in ${st.moves} moves!`), score: pts, secs, again: () => this.deal(el) }), 450);
        }
      } else {
        st.lock = true;
        setTimeout(() => { a.classList.remove('up'); b.classList.remove('up'); st.lock = false; }, 750);
      }
    },
  };

  // ---------- ranking (Cloudflare) ----------
  // Cada sala o evento tiene su propio ranking. El jugador escribe su usuario de xat y se toma su ID y avatar del perfil.
  const RK = { base: ctx.base || RANKING_URL, on: ctx.on !== false, scope: ctx.scope || 'global', me: null };
  RK.ready = () => RK.on && /^https:\/\//.test(RK.base);
  RK.key = game => `${RK.scope}:${game}`;
  const GNAME = () => ({ memoria: L('Memoria', 'Memory'), adivina: L('¿De qué power?', 'Which power?'), reflejos: L('Reflejos', 'Reflexes'), simon: L('Simón', 'Simon') });
  const cleanName = t => String(t || '').replace(/\([^)]*\)/g, '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim().slice(0, 24);
  async function xatProfile(u) {
    const s = await J('https://xat.com/web_gear/chat/profile2.php?n=' + encodeURIComponent(u));
    const a = s && ((s.Err && s.Err.Media) || s.Media) || {};
    if (!a.id) return null;
    const av = String(a.avatar || '').split('#')[0];
    return { u, id: +a.id, name: cleanName(a.nick) || cleanName(a.Name) || u, avatar: /^https:\/\//.test(av) ? av.slice(0, 390) : '' };
  }
  async function rkTop(game, n = 10) { const j = await J(`${RK.base}/top?g=${encodeURIComponent(RK.key(game))}&n=${n}`); return j.top || []; }
  async function rkSave(game, score, secs) {
    const me = RK.me;
    const r = await fetch(`${RK.base}/score`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ g: RK.key(game), u: me.u, id: me.id, name: me.name, avatar: me.avatar, score, secs }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'red');
    return j;
  }
  const RK_ERR = () => ({ espera: L('Espera unos segundos y prueba otra vez.', 'Wait a few seconds and try again.'), usuario: L('Ese usuario de xat no coincide. Revisa cómo se escribe.', 'That xat user does not match. Check the spelling.'), puntaje: L('Ese puntaje no es válido.', 'That score is not valid.') });
  // pantalla de fin de juego, con la opción de guardar el puntaje
  function gameOver(el, game, o) {
    let ov = el.querySelector('.go');
    if (!ov) { ov = document.createElement('div'); el.appendChild(ov); }
    ov.className = 'go';
    ov.innerHTML = `<b class="go-t"></b><span class="go-s"></span><div class="go-b"><button class="go-again">${L('Otra vez', 'Play again')}</button>${RK.ready() && o.score > 0 ? `<button class="go-save" title="${L('Guardar en el ranking', 'Save to ranking')}">${L('Guardar', 'Save')}<span class="lg"> ${L('en el ranking', 'to ranking')}</span></button>` : ''}</div><div class="go-f" hidden></div>`;
    ov.querySelector('.go-t').textContent = o.title;
    ov.querySelector('.go-s').textContent = L(`${o.score} puntos`, `${o.score} points`);
    el.classList.add('over');
    ov.querySelector('.go-again').onclick = () => { el.classList.remove('over'); o.again(); };
    const sv = ov.querySelector('.go-save');
    if (sv) sv.onclick = () => saveFlow(el, ov, game, o.score, o.secs || 0);
  }
  function saveFlow(el, ov, game, score, secs) {
    const f = ov.querySelector('.go-f'), b = ov.querySelector('.go-b');
    f.hidden = false; b.hidden = true; ov.classList.add('form');
    const send = async () => {
      f.innerHTML = `<span class="msg">${L('Guardando…', 'Saving…')}</span>`;
      try {
        const r = await rkSave(game, score, secs);
        f.innerHTML = `<span class="msg"></span><button class="go-again2">${L('Otra vez', 'Play again')}</button>`;
        f.querySelector('.msg').textContent = r.improved
          ? L(`¡Guardado! Puesto ${r.rank} de ${r.total}.`, `Saved! Rank ${r.rank} of ${r.total}.`)
          : L(`Tu mejor puntaje sigue siendo ${r.best.score} (puesto ${r.rank}).`, `Your best is still ${r.best.score} (rank ${r.rank}).`);
        f.querySelector('.go-again2').onclick = () => ov.querySelector('.go-again').click();
        each('ranking', w => WIDGETS.ranking.load(w, game));
      } catch (e) {
        f.innerHTML = `<span class="msg"></span><button class="yes">${L('Reintentar', 'Retry')}</button>`;
        f.querySelector('.msg').textContent = RK_ERR()[e.message] || L('No se pudo guardar. Prueba otra vez.', 'It could not be saved. Try again.');
        if (e.message === 'usuario') { RK.me = null; ctx.onMe && ctx.onMe(null); f.querySelector('.yes').onclick = () => saveFlow(el, ov, game, score, secs); }
        else f.querySelector('.yes').onclick = send;
      }
    };
    if (RK.me) { send(); return; }
    f.innerHTML = `<span class="msg">${L('Escribe tu usuario de xat', 'Type your xat username')}</span><div class="row"><input maxlength="30" autocomplete="off" spellcheck="false" aria-label="${L('Usuario de xat', 'xat username')}"><button class="yes">${L('Buscar', 'Look up')}</button></div>`;
    const inp = f.querySelector('input'); setTimeout(() => inp.focus(), 50);
    const look = async () => {
      const u = inp.value.trim();
      if (!/^[A-Za-z0-9_.\-]{1,30}$/.test(u)) { f.querySelector('.msg').textContent = L('Tu usuario, sin espacios', 'Your username, no spaces'); return; }
      f.querySelector('.msg').textContent = L('Buscando tu perfil…', 'Looking up your profile…');
      let pr = null; try { pr = await xatProfile(u); } catch (e) { }
      if (!pr) { f.querySelector('.msg').textContent = L('No encontré ese usuario de xat', 'That xat user was not found'); return; }
      f.innerHTML = `<span class="who">${pr.avatar ? `<img src="${esc(pr.avatar)}" alt="">` : ''}<span><b></b><br><small></small></span></span><span class="go-b"><button class="yes">${L('Sí, soy yo', "Yes, it's me")}</button><button class="no">${L('No', 'No')}</button></span>`;
      f.querySelector('.who b').textContent = pr.name; f.querySelector('.who small').textContent = 'ID ' + pr.id;
      f.querySelector('.yes').onclick = () => { RK.me = pr; ctx.onMe && ctx.onMe(pr); send(); };
      f.querySelector('.no').onclick = () => saveFlow(el, ov, game, score, secs);
    };
    f.querySelector('.yes').onclick = look;
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') look(); });
  }

  WIDGETS.ranking = {
    games: () => GAMES.filter(g => ctx.shown().includes(g)),
    render(el) {
      el.classList.add('rk');
      const gs = this.games(); if (!gs.includes(this.cur)) this.cur = gs[0];
      const tabs = el.classList.contains('narrow')
        ? `<select class="rk-sel" aria-label="${L('Juego', 'Game')}">${gs.map(g => `<option value="${g}"${g === this.cur ? ' selected' : ''}>${esc(GNAME()[g])}</option>`).join('')}</select>`
        : `<div class="rk-tabs">${gs.map(g => `<button data-g="${g}" aria-pressed="${g === this.cur}">${esc(GNAME()[g])}</button>`).join('')}</div>`;
      el.innerHTML = `<div class="pad"><span class="lab"></span>${gs.length > 1 ? tabs : ''}<ol class="rk-list"></ol></div>`;
      el.querySelector('.lab').textContent = `${L('Ranking', 'Ranking')} · ${gs.length === 1 ? GNAME()[gs[0]] : RK.scope}`;
      el.querySelector('.lab').title = L(`Ranking de ${RK.scope}`, `${RK.scope} ranking`);
      const tb = el.querySelector('.rk-tabs');
      if (tb) tb.onclick = e => { const b = e.target.closest('button'); if (!b) return; this.cur = b.dataset.g; tb.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); this.load(el); };
      const sl = el.querySelector('.rk-sel');
      if (sl) sl.onchange = () => { this.cur = sl.value; this.load(el); };
      this.load(el);
    },
    async load(el, game) {
      if (game && game !== this.cur) return;
      const list = el.querySelector('.rk-list'); if (!list) return;
      if (!this.cur) { list.innerHTML = `<li class="e">${L('Agrega un juego para ver su ranking', 'Add a game to see its ranking')}</li>`; return; }
      if (!RK.ready()) { list.innerHTML = `<li class="e">${L('El ranking todavía no está activo', 'The ranking is not active yet')}</li>`; return; }
      try {
        const top = await rkTop(this.cur, ctx.top || 10);
        if (!top.length) { list.innerHTML = `<li class="e">${L('Todavía nadie. ¡Sé el primero!', 'Nobody yet. Be the first!')}</li>`; return; }
        list.innerHTML = top.map((r, i) => `<li class="${RK.me && +r.id === RK.me.id ? 'me' : ''}"><span class="p">${i + 1}</span>${r.avatar && /^https:\/\//.test(r.avatar) ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">` : '<i></i>'}<span class="n"></span><b>${esc(r.score)}</b></li>`).join('');
        list.querySelectorAll('.n').forEach((n, i) => { n.textContent = top[i].name; n.title = `${top[i].name} · ID ${top[i].id}`; });
      } catch (e) { list.innerHTML = `<li class="e">${L('No se pudo cargar el ranking', 'The ranking could not be loaded')}</li>`; }
    },
  };

  WIDGETS.adivina = {
    pool: () => (S.allPrices || []).filter(p => /^(smiley|kao|animal)$|^super(?!s$)/.test(p.type || '')),
    render(el) {
      el.classList.add('ad');
      el.innerHTML = `<div class="pad"><div class="ad-top"><span class="lab">${L('¿De qué power es?', 'Which power is it?')}</span><span class="n" id="adT"></span></div>
        <div class="ad-art"><i class="strip" id="adS"></i></div><div class="ad-op" id="adO"></div><button class="ad-start" id="adGo">${L('Jugar · 45 segundos', 'Play · 45 seconds')}</button></div>`;
      el.querySelector('#adGo').onclick = () => this.start(el);
      el.querySelector('#adO').onclick = e => this.pick(el, e.target.closest('button'));
      this.st = null; el.querySelector('#adT').textContent = '';
      this.show(el, true);
    },
    start(el) {
      if (this.pool().length < 6) { toast(L('Cargando smileys…', 'Loading smileys…')); return; }
      this.st = { score: 0, end: Date.now() + 45000 };
      el.classList.remove('over'); el.classList.add('playing');
      clearInterval(this.tm); this.tm = setInterval(() => this.tick(el), 250);
      this.show(el); this.tick(el);
    },
    tick(el) {
      if (!this.st || !el.isConnected) { clearInterval(this.tm); return; }
      const left = Math.max(0, Math.ceil((this.st.end - Date.now()) / 1000));
      el.querySelector('#adT').textContent = `${left}s · ${this.st.score} ✓`;
      if (!left) this.finish(el);
    },
    show(el, demo) {
      const pool = this.pool(); if (pool.length < 3) return;
      const pick = () => pool[Math.floor(Math.random() * pool.length)];
      const ok = pick(), opts = [ok];
      while (opts.length < 3) { const o = pick(); if (!opts.some(x => x.name === o.name)) opts.push(o); }
      opts.sort(() => Math.random() - .5);
      this.ans = ok.name;
      const art = el.querySelector('.ad-art'), size = Math.min(96, Math.round(Math.min(art.clientWidth, art.clientHeight) * .8)) || 60;
      strip(el.querySelector('#adS'), smStrip(ok.name), size, () => this.show(el, demo));
      el.querySelector('#adO').innerHTML = demo ? '' : opts.map(o => `<button data-n="${esc(o.name)}">${esc(o.name)}</button>`).join('');
    },
    pick(el, b) {
      if (!b || !this.st || this.lock) return;
      const good = b.dataset.n === this.ans;
      b.classList.add(good ? 'good' : 'bad');
      if (!good) el.querySelector(`#adO [data-n="${CSS.escape(this.ans)}"]`)?.classList.add('good');
      if (good) this.st.score++;
      this.lock = true;
      setTimeout(() => { this.lock = false; if (this.st) this.show(el); }, good ? 350 : 900);
    },
    finish(el) {
      clearInterval(this.tm); el.classList.remove('playing');
      const n = this.st.score; this.st = null;
      gameOver(el, 'adivina', { title: L(`¡${n} aciertos!`, `${n} right!`), score: n * 10, secs: 45, again: () => this.start(el) });
    },
  };

  WIDGETS.reflejos = {
    render(el) {
      el.classList.add('rf');
      el.innerHTML = `<button class="rf-pad" id="rfP"><span class="lab">${L('Reflejos', 'Reflexes')}</span><b id="rfB">${L('Toca para empezar', 'Tap to start')}</b><small id="rfS">${L('3 intentos: toca apenas se ponga de color', '3 tries: tap as soon as it changes color')}</small></button>`;
      el.querySelector('#rfP').onclick = () => this.tap(el);
      this.st = { phase: 'idle', tries: [] };
    },
    tap(el) {
      const st = this.st, b = el.querySelector('#rfB'), sm = el.querySelector('#rfS');
      if (st.phase === 'idle' || st.phase === 'early' || st.phase === 'between') { if (st.phase === 'idle') st.tries = []; this.wait(el); return; }
      if (st.phase === 'wait') { clearTimeout(st.t); el.classList.remove('rf-wait'); b.textContent = L('¡Muy pronto!', 'Too soon!'); sm.textContent = L('Toca para repetir ese intento', 'Tap to repeat that try'); st.phase = 'early'; return; }
      if (st.phase === 'go') {
        const ms = Math.round(performance.now() - st.at);
        el.classList.remove('rf-go');
        if (ms < 100) { b.textContent = L('¡Muy pronto!', 'Too soon!'); sm.textContent = L('Toca para repetir ese intento', 'Tap to repeat that try'); st.phase = 'early'; return; }
        st.tries.push(ms);
        if (st.tries.length < 3) { b.textContent = `${ms} ms`; sm.textContent = L(`Intento ${st.tries.length} de 3 · toca para seguir`, `Try ${st.tries.length} of 3 · tap to go on`); st.phase = 'between'; return; }
        const avg = Math.round(st.tries.reduce((a, c) => a + c, 0) / 3);
        st.phase = 'idle'; b.textContent = L('Toca para empezar', 'Tap to start'); sm.textContent = '';
        gameOver(el, 'reflejos', { title: L(`Promedio: ${avg} ms`, `Average: ${avg} ms`), score: Math.max(0, 1000 - avg), secs: 0, again: () => { st.tries = []; this.wait(el); } });
      }
    },
    wait(el) {
      const st = this.st; st.phase = 'wait';
      el.classList.remove('over', 'rf-go'); el.classList.add('rf-wait');
      el.querySelector('#rfB').textContent = L('Espera…', 'Wait…'); el.querySelector('#rfS').textContent = '';
      clearTimeout(st.t);
      st.t = setTimeout(() => { st.phase = 'go'; el.classList.remove('rf-wait'); el.classList.add('rf-go'); el.querySelector('#rfB').textContent = L('¡Ahora!', 'Now!'); st.at = performance.now(); }, 1200 + Math.random() * 2600);
    },
  };

  WIDGETS.simon = {
    render(el) {
      el.classList.add('sm');
      el.innerHTML = `<div class="pad"><div class="sm-top"><span class="lab">${L('Simón dice', 'Simon says')}</span><span class="n" id="smN"></span></div>
        <div class="sm-area"><div class="sm-grid" id="smG">${[1, 2, 3, 4].map(i => `<button class="sm-b" data-i="${i - 1}" aria-label="${L('Botón', 'Button')} ${i}"></button>`).join('')}</div>
        <button class="sm-go" id="smGo">${L('Empezar', 'Start')}</button></div></div>`;
      el.querySelector('#smGo').onclick = () => this.start(el);
      el.querySelector('#smG').onclick = e => this.press(el, e.target.closest('.sm-b'));
      this.st = null;
    },
    start(el) { this.st = { seq: [], pos: 0, lock: true }; el.classList.remove('over'); el.classList.add('playing'); this.round(el); },
    round(el) {
      const st = this.st; st.seq.push(Math.floor(Math.random() * 4)); st.pos = 0; st.lock = true; el.classList.add('lock');
      el.querySelector('#smN').textContent = L(`Nivel ${st.seq.length}`, `Level ${st.seq.length}`);
      const on = Math.max(240, 520 - st.seq.length * 18), gap = 160;
      st.seq.forEach((v, i) => setTimeout(() => this.flash(el, v, on), 500 + i * (on + gap)));
      setTimeout(() => { if (this.st === st) { st.lock = false; el.classList.remove('lock'); } }, 500 + st.seq.length * (on + gap));
    },
    flash(el, i, ms) { const b = el.querySelectorAll('.sm-b')[i]; if (!b) return; b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), ms); },
    press(el, b) {
      const st = this.st; if (!b || !st || st.lock) return;
      const i = +b.dataset.i; this.flash(el, i, 180);
      if (i !== st.seq[st.pos]) {
        const lvl = st.seq.length - 1; this.st = null; el.classList.remove('playing', 'lock');
        gameOver(el, 'simon', { title: L(`Llegaste al nivel ${lvl + 1}`, `You reached level ${lvl + 1}`), score: Math.min(200, lvl * 10), secs: 0, again: () => this.start(el) });
        return;
      }
      st.pos++;
      if (st.pos === st.seq.length) { st.lock = true; setTimeout(() => this.round(el), 650); }
    },
  };

  return { WIDGETS, RK, gameOver };
}
