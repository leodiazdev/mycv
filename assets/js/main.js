(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const col = { lead: 'var(--lead)', plat: 'var(--plat)', dev: 'var(--dev)', main: 'var(--main)' };
  const page = $('.page');
  let marks = [], paths = [], at = 0, raf = 0, lastW = innerWidth;

  // Abierto como archivo (file://) las carpetas no cargan su index.html solas:
  // se completa el enlace. En GitHub Pages quedan las URLs limpias (/, /en/).
  const local = location.protocol === 'file:';
  const page_ = href => local && href.endsWith('/') ? href + 'index.html' : href;
  $$('a.lang').forEach(a => a.setAttribute('href', page_(a.getAttribute('href'))));

  root.classList.add('js');

  /* ---------- Tema claro / oscuro ---------- */
  const themeBtn = $('.theme');
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme || (darkMQ.matches ? 'dark' : 'light')) === 'dark';
  function syncTheme() {
    const dark = isDark();
    themeBtn.setAttribute('aria-label', themeBtn.dataset[dark ? 'toLight' : 'toDark']);
    themeBtn.title = themeBtn.getAttribute('aria-label');
    // Con una preferencia manual, ambas metas toman el color del tema elegido
    if (root.dataset.theme) $$('meta[name="theme-color"]').forEach(m => m.setAttribute('content', dark ? '#120e20' : '#faf9fd'));
  }
  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncTheme();
  });
  darkMQ.addEventListener('change', syncTheme);
  syncTheme();

  /* ---------- Cambio de idioma: conserva la posición de scroll ---------- */
  $('.lang').addEventListener('click', () => {
    try { sessionStorage.setItem('cv-scroll', scrollY / document.body.scrollHeight); } catch (e) {}
  });
  try {
    const r = sessionStorage.getItem('cv-scroll');
    if (r) { sessionStorage.removeItem('cv-scroll'); scrollTo(0, r * document.body.scrollHeight); }
  } catch (e) {}

  /* ---------- Años de experiencia, calculados desde el primer trabajo ---------- */
  const START = 2009.67;   // sep 2009
  const yrs = $('[data-years]', page);
  if (yrs) { const n = new Date(); yrs.textContent = Math.floor(n.getFullYear() + n.getMonth() / 12 - START); }

  /* ---------- Mapa horizontal: 2009 -> hoy, a escala de tiempo ---------- */
  function map() {
    const svg = $('.map', page), W = svg.clientWidth, names = JSON.parse(page.dataset.lanes);
    const Y = { lead: 30, plat: 78, dev: 126, main: 178 }, now = new Date();
    const z = now.getFullYear() + now.getMonth() / 12;
    // En pantallas chicas se muestran solo los últimos 10 años, para que las ramas cortas se vean
    const narrow = W < 600, a = narrow ? z - 10 : START;
    const X = t => 8 + (t - a) / (z - a) * (W - 24), T = 3.2, wait = x => (x / W * T).toFixed(2) + 's';
    let h = '';
    Object.keys(Y).forEach((k, i) => {
      h += `<path d="M0 ${Y[k]}H${W}" style="stroke:var(--rule)" stroke-dasharray="2 6"/>` +
           `<text ${k === 'main' ? `x="${W}" text-anchor="end"` : 'x="0"'} y="${Y[k] - 11}" style="fill:${col[k]}">${names[i]}</text>`;
    });
    for (let y = Math.ceil(a / 2) * 2; y <= z; y += 2) h += `<text x="${X(y)}" y="212" text-anchor="middle">${y}</text>`;
    const arts = $$('article[data-s]', page);
    const last = Math.max(...arts.map(e => +e.dataset.s));
    h += `<path class="draw" pathLength="1" style="--w:0s;--d:${X(last) / W * T}s;stroke:${col.main}" d="M${X(a)} ${Y.main}H${X(last)}" fill="none" stroke-width="5"/>`;
    arts.forEach((el, i) => {
      const l = el.dataset.lane, f = el.dataset.f;
      if (f && +f <= a) return;                     // terminó antes de la ventana visible
      const cut = +el.dataset.s < a, s = X(Math.max(+el.dataset.s, a));
      const x = f ? Math.max(X(+f), s + 8) : X(z), r = Math.min(16, (x - s) / 2), y = Y[l], m = Y.main;
      const d = (cut ? `M${s} ${y}` : `M${s} ${m}C${s + r * .7} ${m} ${s + r * .3} ${y} ${s + r} ${y}`) + `H${f ? x - r : x}` +
                (f ? `C${x - r * .3} ${y} ${x - r * .7} ${m} ${x} ${m}` : '');
      h += `<path class="draw" pathLength="1" style="--w:${wait(s)};--d:${Math.max(.3, (x - s) / W * T)}s;stroke:${col[l]}" d="${d}" fill="none" stroke-width="4"/>` +
           (cut ? '' : `<circle class="pop" style="--w:${wait(s)};fill:var(--bg);stroke:${col.main}" cx="${s}" cy="${m}" r="5" stroke-width="3"/>`);
      if (!f) h += `<g class="pop" style="--w:${T}s"><circle class="pulse" cx="${x}" cy="${y}" r="7" style="fill:${col[l]}"/><circle cx="${x}" cy="${y}" r="7" style="fill:${col[l]}"/></g>`;
      h += `<path data-i="${i}" d="${d}" fill="none" stroke="transparent" stroke-width="22" style="cursor:pointer;pointer-events:stroke"><title>${el.querySelector('h3').textContent}</title></path>`;
    });
    svg.innerHTML = h;
  }

  /* ---------- Grafo vertical: se mide contra el texto y se dibuja con el scroll ---------- */
  function graph() {
    const log = $('.log', page), svg = $('.graph', page), top = log.getBoundingClientRect().top, H = log.offsetHeight;
    const X = { main: 10, dev: 28, plat: 46, lead: 64 };
    const mid = e => { const r = e.getBoundingClientRect(); return r.top - top + Math.min(r.height / 2, 22); };
    svg.setAttribute('width', 80); svg.setAttribute('height', H);
    const arts = $$('article[data-s]', page), end = mid($('.init .ref', page));
    let h = '', c = ''; marks = []; paths = [];
    const seg = (d, color, w, y0, y1) => {
      h += `<path d="${d}" fill="none" style="stroke:${color}" opacity=".16" stroke-width="${w}"/>` +
           `<path class="p" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" d="${d}" fill="none" style="stroke:${color}" stroke-width="${w}"/>`;
      paths.push([y0, y1]);
    };
    const dot = (x, y, r, color, fill, el) => {
      c += `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${fill};stroke:${color}" stroke-width="3"/>`;
      marks.push([y, el]);
    };
    const first = arts[0].offsetTop + arts[0].offsetHeight - 22;
    h += `<path d="M${X.main} 0V${first}" style="stroke:${col.main}" stroke-width="3" stroke-dasharray="3 9" opacity=".45"/>`;
    seg(`M${X.main} ${first}V${end}`, col.main, 5, first, end);
    arts.forEach(a => {
      const l = a.dataset.lane, x = X[l], m = X.main, y0 = mid($('.ref', a));
      const y1 = a.offsetTop + a.offsetHeight - 22, k = 34, open = !a.dataset.f;
      seg((open ? `M${x} ${y0}` : `M${m} ${y0}C${m} ${y0 + k * .7} ${x} ${y0 + k * .3} ${x} ${y0 + k}`) +
          `V${y1 - k}C${x} ${y1 - k * .3} ${m} ${y1 - k * .7} ${m} ${y1}`, col[l], 4, y0, y1);
      if (open) h += `<circle class="pulse" cx="${x}" cy="${y0}" r="8" style="fill:${col[l]}"/>`;
      dot(open ? x : m, y0, 7, open ? col[l] : col.main, open ? col[l] : 'var(--bg)', a);
      $$('li', a).forEach(li => {   // centro de la primera línea del ítem
        const cs = getComputedStyle(li);
        dot(x, li.getBoundingClientRect().top - top + parseFloat(cs.paddingTop) + parseFloat(cs.lineHeight) / 2, 6, col[l], 'var(--bg)', li);
      });
      dot(m, y1, 5, col.main, col.main, null);
    });
    dot(X.main, end, 8, col.main, col.main, $('.init', page));
    svg.innerHTML = h + c;
    paint();
  }

  const goal = () => still ? 1e9 : innerHeight * .72 - $('.log', page).getBoundingClientRect().top;
  function paint() {
    $$('.graph .p', page).forEach((p, i) => {
      const [a, b] = paths[i];
      p.setAttribute('stroke-dashoffset', 1 - Math.max(0, Math.min(1, (at - a) / (b - a))));
    });
    const cs = $$('.graph circle:not(.pulse)', page);
    marks.forEach(([y, el], i) => {
      const on = at >= y;
      cs[i].classList.toggle('on', on);
      el && el.classList.toggle('on', on);
    });
  }
  function tick() {
    const g = goal(), d = g - at;
    at = Math.abs(d) < .5 || still ? g : at + d * .16;
    paint();
    raf = at === g ? 0 : requestAnimationFrame(tick);
  }
  const go = () => { raf = raf || requestAnimationFrame(tick); };

  $('.map', page).addEventListener('click', ev => {
    const i = ev.target.dataset.i;
    if (i) $$('article[data-s]', page)[i].scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  });
  addEventListener('scroll', go, { passive: true });
  addEventListener('resize', () => {
    if (innerWidth !== lastW) { lastW = innerWidth; map(); graph(); }
    go();
  });

  map(); graph(); go();
  document.fonts.ready.then(() => { graph(); go(); });
})();
