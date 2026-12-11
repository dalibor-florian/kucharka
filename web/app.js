/* Kuchařka – web (funguje z file://, z lokálního serveru, přes Tailscale i z GitHub Pages). Data: window.KUCHARKA z data.js */
(function () {
  'use strict';
  const D = window.KUCHARKA;
  if (!D || !D.recepty) { document.getElementById('grid').innerHTML = '<p class="empty">Chybí data. Spusť <code>node nastroje/sestav.mjs</code>.</p>'; return; }
  const R = D.recepty, S = D.suroviny;
  const byId = Object.fromEntries(R.map((r) => [r.id, r]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const n0 = (x) => Math.round(x || 0);
  const H = (r) => r.makra.na_porci_s_prilohou || r.makra.na_porci;
  const minuty = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`);
  const dny = (d) => (d === 0 ? 'jíst hned' : d === 1 ? '1 den' : d < 5 ? `${d} dny` : `${d} dní`);
  const tecky = (n) => '●'.repeat(n) + '○'.repeat(3 - n);
  const porciTxt = (n) => `${n} ${n === 1 ? 'porce' : n < 5 ? 'porce' : 'porcí'}`;
  const receptuTxt = (n) => `${n} ${n === 1 ? 'recept' : n > 1 && n < 5 ? 'recepty' : 'receptů'}`;
  const NAR = { 1: 'snadné', 2: 'střední', 3: 'náročnější' };
  const mobil = () => window.matchMedia('(max-width: 760px)').matches;
  const imgUrl = (r) => (r.foto ? '../' + r.foto.soubor.split('/').map(encodeURIComponent).join('/') + (r.foto.v ? '?v=' + r.foto.v : '') : null);
  const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* plné / zakázané */ } } };
  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2200); };
  const I = {
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8.3 1.6 1 2.6 2.1 3.1C11 9.4 11 6 12 3z" fill="currentColor"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    snow: '<svg viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    gauge: '<svg viewBox="0 0 24 24"><path d="M4 18a8 8 0 1 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m12 18 4-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    auto: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>',
  };

  // ---------- motiv (světlý / tmavý / podle systému) ----------
  const MOTIVY = ['auto', 'light', 'dark'];
  let motiv = ls.get('kucharka-motiv', 'auto');
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function aplikujMotiv() {
    const t = motiv === 'auto' ? (mq.matches ? 'dark' : 'light') : motiv;
    document.documentElement.dataset.theme = t;
    $('meta[name="theme-color"]').content = t === 'dark' ? '#0d0e11' : '#f6f4f1';
    const b = $('#motiv'); b.innerHTML = I[motiv === 'auto' ? 'auto' : motiv === 'dark' ? 'moon' : 'sun'];
    b.title = { auto: 'Vzhled: podle systému', light: 'Vzhled: světlý', dark: 'Vzhled: tmavý' }[motiv];
  }
  mq.addEventListener?.('change', aplikujMotiv);
  $('#motiv').addEventListener('click', () => { motiv = MOTIVY[(MOTIVY.indexOf(motiv) + 1) % 3]; ls.set('kucharka-motiv', motiv); aplikujMotiv(); toast($('#motiv').title); });
  aplikujMotiv();

  // ---------- index pro hledání ----------
  for (const r of R) {
    r._hledat = norm([r.nazev, r.popis, ...(r.stitky || []).map((t) => D.stitky[t] || t), D.kategorie[r.kategorie], ...[...r.suroviny, ...r.priloha].map((p) => (S[p.id] ? S[p.id].nazev + ' ' + (S[p.id].aliasy || []).join(' ') : p.id))].join(' '));
    r._orechy = (r.alergeny || []).some((a) => a === 'orechy' || a === 'arasidy');
  }
  $('#podtitul').textContent = `${R.length} receptů · meal prep & rychlovky`;

  // ---------- stav ----------
  const st = { q: '', kat: new Set(), typ: new Set(), tag: new Set(), nar: new Set(), cas: 130, kcal: 1000, bilk: 0, bezL: false, bezO: false, sort: 'nazev' };
  const SETY = { kat: st.kat, typ: st.typ, tag: st.tag, nar: st.nar };
  let plan = ls.get('kucharka-plan', []).filter((x) => byId[x.id]);
  let hotovo = new Set(ls.get('kucharka-nakup-hotovo', []));
  const ulozPlan = () => { ls.set('kucharka-plan', plan); $$('.planPocet').forEach((b) => { b.hidden = !plan.length; b.textContent = plan.length; }); };
  const ulozHotovo = () => ls.set('kucharka-nakup-hotovo', [...hotovo]);
  function pridejDoPlanu(r, porce) {
    const ex = plan.find((x) => x.id === r.id);
    if (ex) ex.porce += porce; else plan.push({ id: r.id, porce });
    ulozPlan(); toast(`Do plánu: ${r.nazev} (${porciTxt(porce)})`);
  }

  // ---------- filtry: pilulky, rychlé štítky, šuplík ----------
  const pocty = (fn) => { const m = {}; for (const r of R) for (const k of fn(r)) m[k] = (m[k] || 0) + 1; return m; };
  const pk = pocty((r) => [r.kategorie]), pt = pocty((r) => r.typ_jidla), ps = pocty((r) => r.stitky), pn = pocty((r) => [String(r.narocnost)]);
  const chipHtml = (g, k, label, n, cls = 'chip') => `<button class="${cls}" data-g="${g}" data-k="${esc(k)}">${label}${n != null ? `<span class="n">${n}</span>` : ''}</button>`;
  $('#kategoriePills').innerHTML = chipHtml('kat', '*', 'Vše', null, 'pill') + Object.entries(D.kategorie).filter(([k]) => pk[k]).map(([k, v]) => chipHtml('kat', k, esc(v), null, 'pill')).join('');
  const RYCHLE = [['klasika', '⭐ Klasiky'], ['rychlovka', '⚡ Do 20 min'], ['meal-prep', '📦 Meal prep'], ['vysoky-protein', '💪 Hodně bílkovin'], ['pikantni', '🌶️ Pálivé'], ['airfryer', '🔥 Airfryer'], ['do-mrazaku', '❄️ Do mrazáku']];
  $('#rychle').innerHTML = RYCHLE.filter(([k]) => ps[k]).map(([k, l]) => chipHtml('tag', k, l, null, 'pill')).join('');
  $('#fTyp').innerHTML = Object.entries(D.typy).map(([k, v]) => chipHtml('typ', k, esc(v), pt[k] || 0)).join('');
  const tagPoradi = ['klasika', 'meal-prep', 'do-mrazaku', 'rychlovka', 'vysoky-protein', 'pikantni', 'fit-junk-food', 'airfryer', 'pomaly-hrnec', 'mixer', 'jeden-hrnec', 'jeden-plech', 'studene', 'pres-noc', 'sladke', 'bowl', 'wrap', 'vegetarianske', 'ryba', 'lusteniny'];
  $('#fStitky').innerHTML = tagPoradi.filter((k) => ps[k]).map((k) => chipHtml('tag', k, esc(D.stitky[k] || k), ps[k])).join('');
  $('#fNarocnost').innerHTML = ['1', '2', '3'].map((k) => chipHtml('nar', k, `${tecky(+k)} ${NAR[k]}`, pn[k] || 0)).join('');

  function syncUI() {
    $$('[data-g]').forEach((b) => { const g = b.dataset.g, k = b.dataset.k; b.classList.toggle('on', g === 'kat' && k === '*' ? !st.kat.size : SETY[g].has(k)); });
    $('#hledat').value = st.q; $('#smazat').hidden = !st.q;
    $('#fBezLusten').checked = st.bezL; $('#fBezOrechu').checked = st.bezO;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    const g = b.dataset.g, k = b.dataset.k, set = SETY[g];
    if (g === 'kat') { const jen = set.size === 1 && set.has(k); set.clear(); if (k !== '*' && !jen) set.add(k); b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); }
    else set.has(k) ? set.delete(k) : set.add(k);
    syncUI(); render();
  });
  const rng = (id, out, key, fmt) => { const el = $(id); el.addEventListener('input', () => { st[key] = +el.value; $(out).textContent = fmt(+el.value); render(); }); };
  rng('#fCas', '#oCas', 'cas', (v) => (v >= 130 ? '∞' : minuty(v)));
  rng('#fKcal', '#oKcal', 'kcal', (v) => (v >= 1000 ? '∞' : v + ' kcal'));
  rng('#fBilk', '#oBilk', 'bilk', (v) => v + ' g');
  $('#fBezLusten').addEventListener('change', (e) => { st.bezL = e.target.checked; render(); });
  $('#fBezOrechu').addEventListener('change', (e) => { st.bezO = e.target.checked; render(); });
  $('#hledat').addEventListener('input', (e) => { st.q = e.target.value; $('#smazat').hidden = !st.q; render(); });
  $('#hledat').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.target.blur(); vysledkyNahoru(); } });
  $('#smazat').addEventListener('click', () => { st.q = ''; syncUI(); render(); $('#hledat').focus(); });
  $('#razeni').addEventListener('change', (e) => { st.sort = e.target.value; render(); });

  const otevriFiltry = (ano) => {
    $('#filtry').classList.toggle('open', ano); $('#filtry').setAttribute('aria-hidden', String(!ano));
    $('#scrim').hidden = !ano; document.body.style.overflow = ano ? 'hidden' : '';
  };
  $('#toggleFiltry').addEventListener('click', () => otevriFiltry(true));
  $('#zavritFiltry').addEventListener('click', () => otevriFiltry(false));
  $('#scrim').addEventListener('click', () => otevriFiltry(false));
  $('#zobrazit').addEventListener('click', () => { otevriFiltry(false); vysledkyNahoru(); });
  function resetFiltry() {
    st.kat.clear(); st.typ.clear(); st.tag.clear(); st.nar.clear(); st.q = ''; st.bezL = st.bezO = false;
    for (const [id, out, key, v, t] of [['#fCas', '#oCas', 'cas', 130, '∞'], ['#fKcal', '#oKcal', 'kcal', 1000, '∞'], ['#fBilk', '#oBilk', 'bilk', 0, '0 g']]) { $(id).value = v; st[key] = v; $(out).textContent = t; }
    syncUI(); render();
  }
  $('#reset').addEventListener('click', resetFiltry);
  $('#resetInline').addEventListener('click', () => { resetFiltry(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  const filtruDrawer = () => st.typ.size + st.tag.size + st.nar.size + (st.cas < 130) + (st.kcal < 1000) + (st.bilk > 0) + st.bezL + st.bezO;
  const filtruje = () => !!st.q.trim() || st.kat.size > 0 || filtruDrawer() > 0;
  const vysledkyNahoru = () => { const y = $('#vysledky').getBoundingClientRect().top + window.scrollY - ($('.appbar').offsetHeight + 8); window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); };

  function filtruj() {
    const slova = norm(st.q).split(/\s+/).filter(Boolean);
    const out = R.filter((r) => {
      const h = H(r);
      if (slova.length && !slova.every((w) => r._hledat.includes(w))) return false;
      if (st.kat.size && !st.kat.has(r.kategorie)) return false;
      if (st.typ.size && !r.typ_jidla.some((t) => st.typ.has(t))) return false;
      if (st.tag.size && ![...st.tag].every((t) => r.stitky.includes(t))) return false;
      if (st.nar.size && !st.nar.has(String(r.narocnost))) return false;
      if (st.cas < 130 && r.cas_celkem > st.cas) return false;
      if (st.kcal < 1000 && h.kcal > st.kcal) return false;
      if (h.bilkoviny < st.bilk) return false;
      if (st.bezL && r.stitky.includes('lusteniny')) return false;
      if (st.bezO && r._orechy) return false;
      return true;
    });
    const s = {
      nazev: (a, b) => a.nazev.localeCompare(b.nazev, 'cs'),
      'protein-hustota': (a, b) => H(b).bilkoviny / (H(b).kcal || 1) - H(a).bilkoviny / (H(a).kcal || 1),
      bilkoviny: (a, b) => H(b).bilkoviny - H(a).bilkoviny,
      kcal: (a, b) => H(a).kcal - H(b).kcal,
      cas: (a, b) => a.cas_celkem - b.cas_celkem,
    }[st.sort];
    return out.sort(s);
  }

  // ---------- karta receptu ----------
  function karta(r, extra = '') {
    const h = H(r), img = imgUrl(r);
    return `<article class="rcard" data-id="${r.id}" tabindex="0" aria-label="${esc(r.nazev)}">
      ${img ? `<img src="${img}" alt="" loading="lazy" decoding="async">` : `<div class="noimg">${esc(r.nazev[0])}</div>`}
      <div class="rtop"><span class="gp">${I.clock}${minuty(r.cas_celkem)}</span><span class="sp"></span>${r.stitky.includes('pikantni') ? `<span class="gp hot" title="pálivé">${I.flame}</span>` : ''}<button class="addbtn" data-add="${r.id}" aria-label="Přidat do plánu" title="Přidat do plánu">${I.plus}</button></div>
      <div class="rbot"><span class="rkat">${esc(D.kategorie[r.kategorie])}</span><h3>${esc(r.nazev)}</h3>
        <div class="mac"><span class="k">${n0(h.kcal)} kcal</span><span class="p">${n0(h.bilkoviny)} g B</span></div>${extra}</div>
    </article>`;
  }

  // ---------- řady na úvodní stránce ----------
  function denniVyber(pool, n, sul) {
    const d = new Date(); let seed = ((d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate()) * 7919 + sul * 104729) % 2147483647 || 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const a = [...pool]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, n);
  }
  const SEKCE = [
    { t: 'Tipy na dnešek', s: 'Každý den jiný výběr', feat: true, rs: () => denniVyber(R.filter((r) => ['hlavni-jidla', 'fit-junk-food'].includes(r.kategorie) && r.foto), 8, 1) },
    { t: 'Naše klasiky', s: 'Tvoje oblíbená jídla, jen lepší', f: { tag: 'klasika' }, rs: () => denniVyber(R.filter((r) => r.stitky.includes('klasika')), 12, 2) },
    { t: 'Rychlovky do 20 minut', s: 'Když se nechce vařit', f: { tag: 'rychlovka' }, rs: () => denniVyber(R.filter((r) => r.stitky.includes('rychlovka')), 12, 3) },
    { t: 'Fit junk food', s: 'Burgery, pizza a spol. s makry', f: { kat: 'fit-junk-food' }, rs: () => denniVyber(R.filter((r) => r.kategorie === 'fit-junk-food'), 12, 4) },
    { t: 'Snídaně', s: 'Na ráno i do krabičky', f: { kat: 'snidane' }, rs: () => denniVyber(R.filter((r) => r.kategorie === 'snidane'), 12, 5) },
  ];
  $('#sekce').innerHTML = SEKCE.map((s, i) => `<section class="rail-sec"><div class="rail-head"><div><h2>${esc(s.t)}</h2><p>${esc(s.s)}</p></div><div class="rail-nav">${s.f ? `<button class="link-btn" data-sekce="${i}">Zobrazit vše</button>` : ''}<button class="arrow" data-posun="-1" aria-label="Posunout zpět">‹</button><button class="arrow" data-posun="1" aria-label="Posunout dál">›</button></div></div>
    <div class="rail ${s.feat ? 'feat' : ''}">${s.rs().map((r) => karta(r)).join('')}</div></section>`).join('');
  $('#sekce').addEventListener('click', (e) => {
    const p = e.target.closest('[data-posun]');
    if (p) { const rail = p.closest('.rail-sec').querySelector('.rail'); rail.scrollBy({ left: +p.dataset.posun * rail.clientWidth * 0.8, behavior: 'smooth' }); return; }
    const b = e.target.closest('[data-sekce]'); if (!b) return;
    const f = SEKCE[+b.dataset.sekce].f; resetFiltry();
    if (f.tag) st.tag.add(f.tag); if (f.kat) st.kat.add(f.kat);
    syncUI(); render(); vysledkyNahoru();
  });

  function render() {
    const rs = filtruj(), f = filtruje();
    $('#sekce').hidden = f;
    $('#vysledkyNadpis').textContent = f ? 'Výsledky' : 'Všechny recepty';
    $('#pocet').textContent = f ? `${rs.length} z ${R.length}` : `${R.length}`;
    $('#resetInline').hidden = !f;
    $('#zobrazit').textContent = rs.length ? `Zobrazit ${receptuTxt(rs.length)}` : 'Nic neodpovídá';
    const n = filtruDrawer(); const b = $('#filtrPocet'); b.hidden = !n; b.textContent = n;
    $('#grid').innerHTML = rs.length ? rs.map((r) => karta(r)).join('') : '<p class="empty" style="grid-column:1/-1"><span class="big">🍽️</span>Nic neodpovídá filtrům.</p>';
  }

  // klik na kartu / přidání do plánu
  let zAplikace = false;
  const otevriRecept = (id) => { zAplikace = true; location.hash = 'recept/' + id; };
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) { e.stopPropagation(); const r = byId[add.dataset.add]; pridejDoPlanu(r, r.porce); add.classList.add('added'); add.innerHTML = I.check; setTimeout(() => { add.classList.remove('added'); add.innerHTML = I.plus; }, 1400); return; }
    const c = e.target.closest('.rcard'); if (c) otevriRecept(c.dataset.id);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList?.contains('rcard')) otevriRecept(e.target.dataset.id); });

  // ---------- detail ----------
  function fmtQ(p, f) {
    const m = p.mnozstvi * f;
    if (p.jednotka === 'dle-chuti') return 'dle chuti';
    if (p.jednotka === 'spetka') return 'špetka';
    const c = m >= 100 ? Math.round(m / 5) * 5 : m >= 10 ? Math.round(m) : Math.round(m * 10) / 10;
    const t = String(c).replace('.', ',');
    const u = { g: 'g', ml: 'ml', ks: 'ks', lzice: c === 1 ? 'lžíce' : c < 5 ? 'lžíce' : 'lžic', lzicka: c === 1 ? 'lžička' : c < 5 ? 'lžičky' : 'lžiček' }[p.jednotka] || p.jednotka;
    return `${t} ${u}`;
  }
  function seznamSurovin(pole, f, prefix, hotove) {
    let g = null, o = '';
    pole.forEach((p, i) => {
      if (p.skupina && p.skupina !== g) { g = p.skupina; o += `<li class="grp">${esc(g)}</li>`; }
      const s = S[p.id], key = prefix + i;
      const pozn = [p.poznamka, p.volitelne ? 'volitelné' : null].filter(Boolean).join(', ');
      o += `<li class="${p.volitelne ? 'opt' : ''} ${hotove.has(key) ? 'done' : ''}" data-ing="${key}"><span class="ck">${I.check}</span><span class="q">${esc(fmtQ(p, f))}</span><span class="nm">${esc(s ? s.nazev : p.id)}${pozn ? ` <span class="muted">– ${esc(pozn)}</span>` : ''}</span></li>`;
    });
    return o;
  }
  // režim vaření: displej nezhasne (Wake Lock API, jen přes HTTPS)
  let wakeLock = null, chciWake = false;
  async function nastavWake(ano) {
    chciWake = ano;
    try {
      if (ano && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
      else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch { /* nepovoleno */ }
    $('#detailObsah').classList.toggle('cooking', ano);
  }
  document.addEventListener('visibilitychange', () => { if (chciWake && document.visibilityState === 'visible' && !$('#detail').hidden) nastavWake(true); });

  let detail = null; // { r, porce, hotove }
  function kreslitSuroviny() {
    const { r, porce, hotove } = detail, f = porce / r.porce;
    $('#ingList').innerHTML = seznamSurovin(r.suroviny, f, 's', hotove) + (r.priloha.length ? `<li class="grp">Příloha</li>${seznamSurovin(r.priloha, f, 'p', hotove)}` : '');
    $('#ingPorce').textContent = `(${porciTxt(porce)})`;
    $('#porceOut').textContent = porciTxt(porce);
  }
  function otevriDetail(id) {
    const r = byId[id]; if (!r) { location.hash = ''; return; }
    detail = { r, porce: r.porce, hotove: new Set() };
    const img = imgUrl(r), m = r.makra, h = H(r);
    const ep = h.bilkoviny * 4, ec = h.sacharidy * 4, ef = h.tuky * 9, et = ep + ec + ef || 1;
    const pr = (x) => Math.round((x / et) * 100);
    const umiWake = 'wakeLock' in navigator;
    const box = $('#detailObsah');
    box.innerHTML = `
      <div class="dhero ${img ? '' : 'none'}">${img ? `<img src="${img}" alt="">` : ''}
        <div class="dhero-text"><span class="dkat">${esc(D.kategorie[r.kategorie])}</span><h2>${esc(r.nazev)}</h2>
          <div class="dpills"><span class="gp">${I.clock}${minuty(r.cas_celkem)}</span><span class="gp">${I.gauge}${NAR[r.narocnost]}</span>
            <span class="gp">${I.snow}${r.meal_prep.mrazak ? 'do mrazáku' : 'lednice ' + dny(r.meal_prep.lednice_dni)}</span>${r.stitky.includes('pikantni') ? `<span class="gp hot">${I.flame}pálivé</span>` : ''}</div></div>
      </div>
      <div class="dbody">
        <p class="dpopis">${esc(r.popis)}</p>
        <div class="macro-card">
          <div class="mstats"><div class="ms k"><b>${n0(h.kcal)}</b><span>kcal</span></div><div class="ms p"><b>${n0(h.bilkoviny)} g</b><span>bílkoviny</span></div>
            <div class="ms"><b>${n0(h.sacharidy)} g</b><span>sacharidy</span></div><div class="ms"><b>${n0(h.tuky)} g</b><span>tuky</span></div></div>
          <div class="mbar" title="Podíl energie"><i class="p" style="width:${pr(ep)}%"></i><i class="c" style="width:${pr(ec)}%"></i><i class="f" style="width:${pr(ef)}%"></i></div>
          <div class="mlegend"><span><i class="p"></i>Bílkoviny ${pr(ep)} %</span><span><i class="c"></i>Sacharidy ${pr(ec)} %</span><span><i class="f"></i>Tuky ${pr(ef)} %</span><span>Vláknina ${n0(h.vlaknina)} g</span></div>
          <p class="mnote">Na 1 porci${m.na_porci_s_prilohou ? ` včetně přílohy. Bez přílohy: ${n0(m.na_porci.kcal)} kcal, ${n0(m.na_porci.bilkoviny)} g B, ${n0(m.na_porci.sacharidy)} g S, ${n0(m.na_porci.tuky)} g T` : ''}.</p>
        </div>
        <div class="info-grid">
          <div class="tile"><span>Příprava</span><b>${minuty(r.cas.priprava)}</b></div><div class="tile"><span>Vaření</span><b>${minuty(r.cas.vareni)}</b></div>
          <div class="tile"><span>Náročnost</span><b>${tecky(r.narocnost)} ${NAR[r.narocnost]}</b></div><div class="tile"><span>Lednice</span><b>${dny(r.meal_prep.lednice_dni)}</b></div>
          <div class="tile"><span>Mrazák</span><b>${r.meal_prep.mrazak ? 'ano' : 'ne'}</b></div><div class="tile"><span>Kdy</span><b>${r.typ_jidla.map((t) => D.typy[t]).join(', ')}</b></div>
          <div class="tile"><span>Vybavení</span><b>${r.vybaveni.map((v) => D.vybaveni[v] || v).join(', ') || '–'}</b></div><div class="tile"><span>Porce v receptu</span><b>${porciTxt(r.porce)}</b></div>
        </div>
        <div class="dtags">${r.stitky.map((t) => `<span class="tag">${esc(D.stitky[t] || t)}</span>`).join('')}${r.alergeny.length ? `<span class="tag warn">alergeny: ${esc(r.alergeny.join(', '))}</span>` : ''}</div>
        <div class="dtabs" role="tablist"><button data-tab="suroviny" class="on">Suroviny</button><button data-tab="postup">Postup</button><button data-tab="vic">Tipy a info</button></div>
        <div class="dgrid">
          <section class="dsec on" data-sec="suroviny"><h3>Suroviny <small id="ingPorce"></small></h3><p class="hint">Klepnutím odškrtneš, počet porcí změníš dole.</p><ul class="ing" id="ingList"></ul></section>
          <section class="dsec" data-sec="postup"><div class="sec-head"><h3>Postup</h3>${umiWake ? `<label class="switch"><input type="checkbox" id="wakeIn" ${chciWake ? 'checked' : ''}><span class="track"></span>Režim vaření</label>` : ''}</div>
            <ol class="steps">${r.postup.map((k) => `<li>${esc(k)}</li>`).join('')}</ol></section>
          <section class="dsec" data-sec="vic"><div class="vic-grid">
            ${r.tipy.length ? `<div><h4>Tipy</h4>${r.tipy.map((t) => `<div class="note">${esc(t)}</div>`).join('')}</div>` : ''}
            <div>${r.varianty.length ? `<h4>Varianty</h4><ul class="plain">${r.varianty.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
              <h4>Skladování</h4><p>Lednice: ${dny(r.meal_prep.lednice_dni)} · Mrazák: ${r.meal_prep.mrazak ? 'ano' : 'ne'}${r.meal_prep.ohrev ? `<br>${esc(r.meal_prep.ohrev)}` : ''}</p>
              ${r.inspirace.length ? `<h4>Inspirace</h4><ul class="plain">${r.inspirace.map((z) => `<li>${z.url ? `<a href="${esc(z.url)}" target="_blank" rel="noopener">${esc(z.nazev || z.url)}</a>` : esc(z.nazev)}</li>`).join('')}</ul>` : ''}</div>
          </div>
          ${r.foto ? `<p class="credit">Foto (ilustrační): ${esc(r.foto.autor || '')}, ${r.foto.licence_url ? `<a href="${esc(r.foto.licence_url)}" target="_blank" rel="noopener">${esc(r.foto.licence || '')}</a>` : esc(r.foto.licence || '')}${r.foto.zdroj_url ? ` – <a href="${esc(r.foto.zdroj_url)}" target="_blank" rel="noopener">zdroj</a>` : ''}</p>` : ''}</section>
        </div>
      </div>`;
    box.classList.toggle('cooking', chciWake);
    kreslitSuroviny();
    $('#detail').hidden = false; document.body.style.overflow = 'hidden';
    box.scrollTop = 0;
  }
  // události detailu (jednou, delegovaně)
  $('#detailObsah').addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) { $$('.dtabs button').forEach((b) => b.classList.toggle('on', b === t)); $$('.dsec').forEach((s) => s.classList.toggle('on', s.dataset.sec === t.dataset.tab)); return; }
    if (e.target.closest('a')) return;
    const li = e.target.closest('[data-ing]');
    if (li) { const k = li.dataset.ing; detail.hotove.has(k) ? detail.hotove.delete(k) : detail.hotove.add(k); li.classList.toggle('done'); return; }
    const step = e.target.closest('.steps li'); if (step) step.classList.toggle('done');
  });
  $('#detailObsah').addEventListener('change', (e) => { if (e.target.id === 'wakeIn') nastavWake(e.target.checked); });
  $$('.actionbar [data-p]').forEach((b) => b.addEventListener('click', () => { if (!detail) return; detail.porce = Math.max(1, detail.porce + +b.dataset.p); kreslitSuroviny(); }));
  $('#doPlanu').addEventListener('click', () => { if (detail) pridejDoPlanu(detail.r, detail.porce); });

  const zavriDetail = () => { if ($('#detail').hidden) return; $('#detail').hidden = true; document.body.style.overflow = ''; detail = null; if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } };
  let posledni = 'recepty';
  const zpet = () => { if (zAplikace) { zAplikace = false; history.back(); } else location.hash = posledni === 'recepty' ? '' : posledni; };
  $('#detail').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) zpet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('#detail').hidden) zpet(); else if ($('#filtry').classList.contains('open')) otevriFiltry(false); } });

  // ---------- záložky / router ----------
  function prepni(view) {
    posledni = view;
    $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === view));
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + view));
    if (view === 'plan') renderPlan();
    if (view === 'akce') renderAkce();
  }
  $$('.tab').forEach((t) => t.addEventListener('click', () => { location.hash = t.dataset.view === 'recepty' ? '' : t.dataset.view; window.scrollTo({ top: 0 }); }));
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('recept/')) { otevriDetail(h.slice(7)); return; }
    zavriDetail(); otevriFiltry(false);
    prepni(['plan', 'akce'].includes(h) ? h : 'recepty');
  }
  window.addEventListener('hashchange', route);

  // ---------- plán a nákupní seznam ----------
  function nakupData(sPrilohou) {
    const sum = new Map(), koreni = new Set();
    for (const it of plan) {
      const r = byId[it.id]; const f = it.porce / r.porce;
      for (const p of [...r.suroviny, ...(sPrilohou ? r.priloha : [])]) {
        if (p.volitelne) continue;
        if (p.jednotka === 'dle-chuti' || p.jednotka === 'spetka' || !p.gramy) { koreni.add(p.id); continue; }
        const x = sum.get(p.id) || { g: 0, recepty: new Set() };
        x.g += p.gramy * f; x.recepty.add(r.nazev); sum.set(p.id, x);
      }
    }
    const skup = {};
    for (const [id, x] of sum) {
      const s = S[id] || { nazev: id, kategorie: 'ostatni' };
      let txt, pkg = '';
      if (s.hmotnost_ks && s.baleni && s.baleni.jednotka === 'ks') txt = `${Math.ceil(x.g / s.hmotnost_ks - 0.15)} ks`;
      else if (s.baleni && s.baleni.jednotka === 'ml' && s.hustota) txt = `${Math.ceil(x.g / s.hustota / 10) * 10} ml`;
      else txt = x.g >= 1000 ? `${(Math.ceil(x.g / 50) * 50 / 1000).toString().replace('.', ',')} kg` : `${x.g > 100 ? Math.ceil(x.g / 10) * 10 : Math.ceil(x.g)} g`;
      if (s.baleni && s.baleni.mnozstvi) {
        const mnoz = s.baleni.jednotka === 'ks' ? x.g / (s.hmotnost_ks || 1) : s.baleni.jednotka === 'ml' ? x.g / (s.hustota || 1) : x.g;
        pkg = `${Math.max(1, Math.ceil(mnoz / s.baleni.mnozstvi - 0.05))}× ${s.baleni.popis || s.baleni.mnozstvi + ' ' + s.baleni.jednotka}`;
      }
      (skup[s.kategorie] = skup[s.kategorie] || []).push({ id, nazev: s.nazev, txt, pkg, recepty: [...x.recepty] });
    }
    for (const k in skup) skup[k].sort((a, b) => a.nazev.localeCompare(b.nazev, 'cs'));
    return { skup, koreni: [...koreni].map((id) => (S[id] ? S[id].nazev : id)).sort((a, b) => a.localeCompare(b, 'cs')) };
  }
  const poradiOdd = Object.keys(D.oddeleni);
  function nakupText() {
    const { skup, koreni } = nakupData($('#nakupPrilohy').checked);
    let t = 'NÁKUPNÍ SEZNAM\n';
    for (const k of poradiOdd) { const pol = (skup[k] || []).filter((x) => !hotovo.has(x.id)); if (pol.length) t += `\n${D.oddeleni[k]}\n` + pol.map((x) => `- ${x.txt} ${x.nazev}${x.pkg ? ` (${x.pkg})` : ''}`).join('\n') + '\n'; }
    if (koreni.length) t += `\nKoření (zkontroluj doma): ${koreni.join(', ')}\n`;
    return t + '\nRECEPTY\n' + plan.map((x) => `- ${byId[x.id].nazev} – ${porciTxt(x.porce)}`).join('\n');
  }
  function stavNakupu() {
    const vse = $$('#nakup [data-hot]'), n = vse.filter((i) => i.checked).length;
    $('#nakupBar').style.width = vse.length ? `${(n / vse.length) * 100}%` : '0';
    $('#nakupStav').textContent = vse.length ? (n === vse.length ? 'Všechno nakoupeno 🎉' : `Nakoupeno ${n} z ${vse.length} položek`) : '';
  }
  function renderPlan() {
    const el = $('#planSeznam');
    if (!plan.length) {
      el.innerHTML = '<div class="empty"><span class="big">🗓️</span>Plán je prázdný.<br>Přidej recepty tlačítkem <b>+</b> na kartě nebo v detailu receptu.</div>';
      $('#planSouhrn').innerHTML = ''; $('#nakup').innerHTML = '<p class="muted">Nákupní seznam se vytvoří z receptů v plánu.</p>'; stavNakupu(); return;
    }
    el.innerHTML = plan.map((it, i) => { const r = byId[it.id], h = H(r), img = imgUrl(r); return `<div class="pitem">${img ? `<img class="th" src="${img}" alt="" data-open="${r.id}" loading="lazy">` : ''}
      <div class="nm" data-open="${r.id}">${esc(r.nazev)}<small>${n0(h.kcal)} kcal · ${n0(h.bilkoviny)} g B · ${dny(r.meal_prep.lednice_dni)} v lednici</small></div>
      <div class="stepper sm"><button data-i="${i}" data-d="-1" aria-label="Méně">−</button><span>${it.porce}</span><button data-i="${i}" data-d="1" aria-label="Více">+</button></div>
      <button class="x" data-del="${i}" title="Odebrat" aria-label="Odebrat">×</button></div>`; }).join('');
    const porci = plan.reduce((a, x) => a + x.porce, 0);
    const kcal = plan.reduce((a, x) => a + H(byId[x.id]).kcal * x.porce, 0), b = plan.reduce((a, x) => a + H(byId[x.id]).bilkoviny * x.porce, 0);
    $('#planSouhrn').innerHTML = `<div class="stats"><div class="stat"><b>${porci}</b><span>${porci === 1 ? 'porce' : porci < 5 ? 'porce' : 'porcí'} celkem</span></div>
      <div class="stat k"><b>${n0(kcal / porci)}</b><span>kcal na porci</span></div><div class="stat p"><b>${n0(b / porci)} g</b><span>bílkovin na porci</span></div></div>`;
    const { skup, koreni } = nakupData($('#nakupPrilohy').checked);
    let o = '<div class="shop">';
    for (const k of [...poradiOdd, ...Object.keys(skup).filter((k) => !poradiOdd.includes(k))]) {
      if (!skup[k]) continue;
      o += `<h4>${esc(D.oddeleni[k] || k)}</h4>` + skup[k].map((x) => `<label class="${hotovo.has(x.id) ? 'done' : ''}" title="${esc(x.recepty.join(', '))}"><input type="checkbox" data-hot="${x.id}" ${hotovo.has(x.id) ? 'checked' : ''}><span class="ck">${I.check}</span><span class="amt">${esc(x.txt)}</span><span class="t">${esc(x.nazev)} ${x.pkg ? `<span class="pk">(${esc(x.pkg)})</span>` : ''}</span></label>`).join('');
    }
    if (koreni.length) o += `<h4>Koření a drobnosti (zkontroluj doma)</h4><p class="muted">${esc(koreni.join(', '))}</p>`;
    $('#nakup').innerHTML = o + '</div>';
    stavNakupu();
  }
  $('#planSeznam').addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-open]'); if (!t) return;
    if (t.dataset.del != null) { plan.splice(+t.dataset.del, 1); ulozPlan(); renderPlan(); }
    else if (t.dataset.d) { const it = plan[+t.dataset.i]; it.porce = Math.max(1, it.porce + +t.dataset.d); ulozPlan(); renderPlan(); }
    else if (t.dataset.open) otevriRecept(t.dataset.open);
  });
  $('#nakup').addEventListener('change', (e) => { const id = e.target.dataset.hot; if (!id) return; e.target.checked ? hotovo.add(id) : hotovo.delete(id); ulozHotovo(); e.target.closest('label').classList.toggle('done', e.target.checked); stavNakupu(); });
  $('#nakupPrilohy').addEventListener('change', renderPlan);
  $('#planVymazat').addEventListener('click', () => { if (!plan.length) return; plan = []; hotovo = new Set(); ulozPlan(); ulozHotovo(); renderPlan(); toast('Plán vyprázdněn'); });
  $('#nakupOdskrtnout').addEventListener('click', () => { hotovo = new Set(); ulozHotovo(); renderPlan(); });
  $('#nakupTisk').addEventListener('click', () => window.print());
  $('#nakupKopirovat').addEventListener('click', () => {
    const t = nakupText();
    const zaloha = () => { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Zkopírováno'); };
    navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(t).then(() => toast('Zkopírováno'), zaloha) : zaloha();
  });
  if (navigator.share) { const b = $('#nakupSdilet'); b.hidden = false; b.addEventListener('click', () => navigator.share({ title: 'Nákupní seznam', text: nakupText() }).catch(() => {})); }

  // ---------- podle akcí ----------
  const surIndex = Object.entries(S).map(([id, s]) => ({ id, nazev: s.nazev, klice: [s.nazev, ...(s.aliasy || [])].map(norm) }));
  function najdiSuroviny(vyraz) {
    const v = norm(vyraz).trim(); if (v.length < 3) return [];
    const kmen = (w) => w.slice(0, Math.max(4, w.length - (w.length >= 7 ? 3 : 2)));
    const slova = v.split(/\s+/).map(kmen);
    const hit = surIndex.filter((s) => s.klice.some((k) => k.includes(v) || slova.every((w) => k.includes(w))));
    const vedlejsi = (s) => ['koreni', 'omacky'].includes(S[s.id].kategorie);
    return (hit.some((s) => !vedlejsi(s)) ? hit.filter((s) => !vedlejsi(s)) : hit).map((s) => s.id);
  }
  function renderAkce() {
    const vstup = $('#akceVstup').value; ls.set('kucharka-akce', vstup);
    const vyrazy = vstup.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
    const shody = new Map();
    for (const v of vyrazy) for (const id of najdiSuroviny(v)) shody.set(id, v);
    $('#akceShody').innerHTML = vyrazy.map((v) => { const ids = [...shody].filter(([, x]) => x === v).map(([id]) => S[id].nazev); return `<span class="chip ${ids.length ? 'on' : ''}" title="${esc(ids.join(', '))}">${esc(v)} ${ids.length ? '→ ' + esc(ids.slice(0, 3).join(', ')) + (ids.length > 3 ? '…' : '') : '(nenalezeno)'}</span>`; }).join('');
    if (!shody.size) { $('#akceVysledky').innerHTML = vyrazy.length ? '<p class="empty" style="grid-column:1/-1">Žádná shoda se surovinami v receptech.</p>' : ''; return; }
    const skore = R.map((r) => {
      const pol = [...r.suroviny, ...r.priloha].filter((p) => !p.volitelne);
      const celkem = pol.reduce((a, p) => a + (p.gramy || 0), 0) || 1;
      const hit = pol.filter((p) => shody.has(p.id));
      const vyrazu = new Set(hit.map((p) => shody.get(p.id))).size;
      const podil = hit.reduce((a, p) => a + (p.gramy || 0), 0) / celkem;
      return { r, hit, sk: vyrazu * 10 + podil * 10, podil };
    }).filter((x) => x.hit.length).sort((a, b) => b.sk - a.sk).slice(0, 60);
    $('#akceVysledky').innerHTML = skore.map((x) => karta(x.r, `<div class="vyuzije">Využije: <b>${esc([...new Set(x.hit.map((p) => S[p.id].nazev))].join(', '))}</b> · ${Math.round(x.podil * 100)} %</div>`)).join('');
  }
  $('#akceVstup').value = ls.get('kucharka-akce', '');
  $('#akceVstup').addEventListener('input', renderAkce);
  $$('[data-ex]').forEach((b) => b.addEventListener('click', () => { const ta = $('#akceVstup'); ta.value = (ta.value.trim() ? ta.value.trim().replace(/,?$/, ', ') : '') + b.dataset.ex; renderAkce(); }));

  // ---------- offline / instalace na plochu ----------
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  ulozPlan(); syncUI(); render(); route();
})();
