import { CITIES, PLATFORMS, appUrl, storeUrl } from './cities.js?v=4';
import { cityAt, localTime, autoTraffic, quote, rank, haversineKm } from './fare.js?v=4';
import { LANGS, dict, pickLang, tr } from './i18n.js?v=4';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const langIdx = () => Object.keys(LANGS).indexOf(lang);

let lang = pickLang();
const t = (k, v) => tr(lang, k, v);
const pts = { from: null, to: null };   // {lat, lon, name, key?, place?}
let route = null, traffic = 'auto', actual = {}, side = 'from', routeSeq = 0, searchSeq = 0, opts = [], active = -1, installEvt = null, msgKey = null, busy = false;

// ---------- 地圖 ----------
const map = L.map('map', { zoomControl: false }).setView(CITIES[0].center, 12);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
map.attributionControl.setPrefix(false).setPosition('topright');
const marks = {}; let line = null, mapSide = null;
map.on('click', e => { const s = mapSide || (!pts.from ? 'from' : !pts.to ? 'to' : side); mapSide = null; finish(); setPoint(s, { lat: e.latlng.lat, lon: e.latlng.lng, key: 'pinned' }, true); });

function drawMap() {
  for (const s of ['from', 'to']) {
    marks[s]?.remove(); marks[s] = null;
    if (pts[s]) marks[s] = L.marker([pts[s].lat, pts[s].lon], { icon: L.divIcon({ className: 'pin ' + s, iconSize: [20, 20] }), keyboard: false }).addTo(map);
  }
  line?.remove(); line = null;
  if (route?.coords) line = L.polyline(route.coords, { color: '#0B63CE', weight: 5, opacity: .85 }).addTo(map);
  const p = ['from', 'to'].filter(s => pts[s]).map(s => [pts[s].lat, pts[s].lon]);
  if (p.length === 2) map.fitBounds(line ? line.getBounds() : p, { paddingTopLeft: [30, 30], paddingBottomRight: [30, 56], animate: false });
  else if (p.length) map.setView(p[0], 14, { animate: false });
}

// ---------- 地點 ----------
const nameOf = p => !p ? '' : p.place ? p.place[langIdx()] : p.name || t(p.key || 'pinned');

function setPoint(s, p, reverse) {
  pts[s] = p; route = null; actual = {}; msg(null);
  side = s === 'from' ? 'to' : s;
  $('#' + s).value = nameOf(p);
  drawMap(); updateRoute();
  if (p && reverse) reverseName(s, p);
}

async function getJSON(url, ms = 9000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const photonLang = () => lang === 'en' ? '&lang=en' : '';
function photonLabel(f) {
  const a = f.properties, main = a.name || [a.street, a.housenumber].filter(Boolean).join(' ');
  const sub = [a.name && a.street, a.district, a.city, a.country].filter((x, i, l) => x && x !== main && l.indexOf(x) === i).join(', ');
  return { name: main || sub, sub };
}
async function reverseName(s, p) {
  try {
    const d = await getJSON(`https://photon.komoot.io/reverse?lat=${p.lat}&lon=${p.lon}&layer=house&layer=street${photonLang()}`);
    if (pts[s] !== p || !d.features[0]) return;
    p.name = photonLabel(d.features[0]).name;
    if (document.activeElement !== $('#' + s)) $('#' + s).value = nameOf(p);
    render();
  } catch { /* 名稱查不到就維持「地圖上的點」 */ }
}

$('#locate').onclick = () => {
  if (!navigator.geolocation) return msg('geoFail');
  $('#locate').disabled = true;
  navigator.geolocation.getCurrentPosition(
    g => { $('#locate').disabled = false; finish(); setPoint('from', { lat: g.coords.latitude, lon: g.coords.longitude, key: 'myPos' }, true); },
    e => { $('#locate').disabled = false; msg(e.code === 1 ? 'geoDenied' : 'geoFail'); },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
};
$('#swap').onclick = () => {
  finish(); [pts.from, pts.to] = [pts.to, pts.from]; route = null; actual = {}; msg(null);
  for (const s of ['from', 'to']) $('#' + s).value = nameOf(pts[s]);
  drawMap(); updateRoute();
};

// ---------- 搜尋 ----------
const home = () => (pts.from && cityAt(pts.from)) || (pts.to && cityAt(pts.to)) ||
  CITIES.find(c => c.tz === Intl.DateTimeFormat().resolvedOptions().timeZone) || CITIES[0];
let timer;
function closeList() { $('#list').hidden = true; opts = []; active = -1; clearTimeout(timer); searchSeq++; for (const s of ['from', 'to']) { $('#' + s).setAttribute('aria-expanded', 'false'); $('#' + s).removeAttribute('aria-activedescendant'); } }
function showList(items, note, head) {
  opts = items; active = -1;
  const ul = $('#list'); ul.replaceChildren();
  const s = side, bar = el('li', { className: 'bar' },
    el('button', { type: 'button', textContent: t('pickMap'), onclick: () => { mapSide = s; finish(); msg('tapMap'); } }),
    el('button', { type: 'button', textContent: t('cancel'), onclick: finish }));
  bar.setAttribute('role', 'presentation'); ul.append(bar);
  if (head) ul.append(el('li', { className: 'head', textContent: head }));
  items.forEach((o, i) => {
    const li = el('li', { id: 'o' + i }, o.label); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
    if (o.sub) li.append(el('small', { textContent: o.sub }));
    li.onmousedown = e => e.preventDefault(); li.onclick = () => choose(o); ul.append(li);
  });
  if (note) ul.append(el('li', { className: 'note', textContent: note }));
  ul.hidden = false; $('#' + side).setAttribute('aria-expanded', 'true');
}
function choose(o) { if (o.run) return o.run(); const s = side; setPoint(s, o.point); finish(); }
// 離開搜尋：收起清單，把沒選定的文字還原
function finish() {
  closeList(); clearTimeout(finish.h); document.body.classList.remove('searching');
  for (const s of ['from', 'to']) { $('#' + s).value = nameOf(pts[s]); $('#' + s).blur(); }
  map.invalidateSize({ animate: false }); if (pts.from || pts.to) drawMap();
}
const local = q => {
  const cs = q ? CITIES : [home()], n = q.toLowerCase();
  return cs.flatMap(c => c.places).filter(p => !q || p.slice(0, 4).some(x => x.toLowerCase().includes(n)))
    .map(p => ({ label: p[langIdx()], point: { lat: p[4], lon: p[5], place: p } }));
};
async function search(q) {
  const seq = ++searchSeq, near = local(q).slice(0, 4), [lat, lon] = pts.from ? [pts.from.lat, pts.from.lon] : home().center;
  showList(near, t('searching'));
  try {
    const d = await getJSON(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=7&lat=${lat}&lon=${lon}${photonLang()}`);
    if (seq !== searchSeq) return;
    const seen = new Set(), found = d.features.map(f => { const l = photonLabel(f), [x, y] = f.geometry.coordinates; return { label: l.name, sub: l.sub, point: { lat: y, lon: x, name: l.name } }; })
      .filter(o => o.label && !seen.has(o.label + o.sub) && seen.add(o.label + o.sub));
    const all = [...near, ...found];
    showList(all, all.length ? '' : t('noResult'));
  } catch {
    if (seq !== searchSeq) return;
    if (!navigator.onLine) return showList(near, t('offline'));
    showList([...near, { label: t('searchAlt', { q }), run: () => searchAlt(q) }]);
  }
}
// 備援：主要搜尋沒回應時，由使用者點選才查 Nominatim（該服務不允許邊打邊查）
async function searchAlt(q) {
  const seq = ++searchSeq; showList([], t('searching'));
  try {
    const { box: [s, w, n, e] } = home();
    const d = await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=7&accept-language=${lang}&viewbox=${w},${n},${e},${s}&q=${encodeURIComponent(q)}`);
    if (seq !== searchSeq) return;
    const found = d.map(x => { const [name, ...rest] = x.display_name.split(', '); return { label: x.name || name, sub: rest.join(', '), point: { lat: +x.lat, lon: +x.lon, name: x.name || name } }; });
    showList(found, found.length ? '' : t('noResult'));
  } catch { if (seq === searchSeq) showList([], t('searchFail')); }
}
for (const s of ['from', 'to']) {
  const inp = $('#' + s);
  inp.onfocus = () => {
    if (side !== s || $('#list').hidden) { side = s; inp.select(); showList(local(''), '', t('popular')); }
    // 等點擊事件結束再改版面，避免 iOS 點到位移後的元素
    clearTimeout(finish.h); finish.h = setTimeout(() => { document.body.classList.add('searching'); scrollTo(0, 0); }, 80);
  };
  inp.oninput = () => {
    clearTimeout(timer); searchSeq++; const q = inp.value.trim();
    if (!q) { if (pts[s]) { pts[s] = null; route = null; actual = {}; routeSeq++; busy = false; msg(null); drawMap(); render(); } return showList(local(''), '', t('popular')); }
    showList(local(q).slice(0, 4), t('searching'));
    if (q.length > 1) timer = setTimeout(() => search(q), 350); else showList(local(q));
  };
  inp.onkeydown = e => {
    if (e.isComposing || e.keyCode === 229) return;   // 中文、日文輸入法選字中
    if (e.key === 'Escape') return finish();
    if (e.key === 'Enter') { e.preventDefault(); const o = opts[active]; if (o) choose(o); else inp.blur(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !opts.length) return;
    e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
    document.querySelectorAll('#list [role=option]').forEach((li, i) => { li.setAttribute('aria-selected', i === active); if (i === active) li.scrollIntoView({ block: 'nearest' }); });
    inp.setAttribute('aria-activedescendant', 'o' + active);
  };
}
$('#form').onsubmit = e => e.preventDefault();
document.querySelectorAll('.field').forEach(f => f.addEventListener('click', e => { if (!e.target.closest('button,input')) $('#' + f.dataset.side).focus(); }));
// 手機收起鍵盤會觸發 blur，所以不能靠 blur 關清單；只有桌機點外面、或用 Tab 離開才關
document.addEventListener('pointerdown', e => { if (!$('#list').hidden && matchMedia('(min-width:860px)').matches && !$('#form').contains(e.target) && !$('#map').contains(e.target)) finish(); });
$('#form').addEventListener('focusout', e => { if (e.relatedTarget && !$('#form').contains(e.relatedTarget)) finish(); });

// ---------- 路線 ----------
async function updateRoute() {
  const seq = ++routeSeq, { from: a, to: b } = pts;
  busy = false;
  if (!a || !b) return render();
  const line = haversineKm(a, b);
  if (!cityAt(a)) { msg('unsupported'); return render(); }
  if (line > 150 || line < 0.1) { msg('far'); return render(); }
  busy = true; render();
  let r;
  try {
    const d = await getJSON(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=simplified&geometries=geojson`);
    r = { km: d.routes[0].distance / 1000, min: d.routes[0].duration / 60, coords: d.routes[0].geometry.coordinates.map(([x, y]) => [y, x]) };
  } catch (e) {
    r = /HTTP 400/.test(e.message) ? null : { km: line * 1.35, min: line * 1.35 / 35 * 60, rough: true };
  }
  if (seq !== routeSeq) return;
  busy = false; route = r;
  msg(!r ? 'noRoute' : r.rough ? 'roughTrip' : null);
  drawMap(); render();
}

// ---------- 畫面 ----------
function msg(key) { msgKey = key; $('#msg').hidden = !key; $('#msg').textContent = key ? t(key) : ''; }
function toast(s) { const n = $('#toast'); n.textContent = s; n.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => n.hidden = true, 3500); }

const os = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios'
  : /Android/.test(navigator.userAgent) ? 'android' : 'desktop';

// 用真正的連結而不是程式跳轉，手機瀏覽器才會穩定地開啟 App
function openLink(id, className) {
  const p = PLATFORMS[id], a = { ...pts.from, name: nameOf(pts.from) }, b = { ...pts.to, name: nameOf(pts.to) };
  const n = el('a', { className, href: appUrl(p, a, b, os), textContent: t('open', { p: p.name }) });
  if (p.link || os === 'desktop') { n.target = '_blank'; n.rel = 'noopener'; }
  if (!p.link) n.onclick = () => { navigator.clipboard?.writeText(b.name).then(() => toast(t('copied'))).catch(() => {}); };
  return n;
}

function openHint(id) {
  const p = PLATFORMS[id];
  const n = el('p', { className: 'hint', textContent: p.link || os !== 'desktop' ? t(p.fills === 'both' ? 'fillBoth' : 'fillTo', { p: p.name }) : t('phoneOnly') });
  if (!p.link && os !== 'desktop') n.append(' ', el('a', { href: storeUrl(p, os), target: '_blank', rel: 'noopener', textContent: t('store') }));
  return n;
}

function renderTraffic() {
  $('#traffic .seg').replaceChildren(...['auto', 'quiet', 'normal', 'peak'].map(k => {
    const b = el('button', { type: 'button', textContent: t(k), onclick: () => { traffic = k; renderTraffic(); render(); } });
    b.setAttribute('aria-pressed', traffic === k); return b;
  }));
}

function render() {
  const box = $('#result');
  if (!route) {
    const need = !pts.to ? 'to' : !pts.from ? 'from' : null;
    box.replaceChildren(el('p', { className: 'empty', textContent: busy ? t('calc') : msgKey && !need ? '' : `${t('start')} ${t('tapMap')}` }));
    // 不用打字也能選：直接列出常用地點
    if (need) box.append(el('h2', { textContent: `${t(need)}：${t('popular')}` }), el('div', { className: 'chips' }, ...local('').map(o =>
      el('button', { type: 'button', textContent: o.label, onclick: () => { setPoint(need, o.point); scrollTo(0, 0); } }))));
    return;
  }
  const city = cityAt(pts.from), level = traffic === 'auto' ? autoTraffic(localTime(city.tz)) : traffic;
  const q = quote(city, route.km, route.min, level), r = rank(q.rides, actual), best = r.list[0], next = r.list[1];
  const money = n => city.symbol + Math.round(n).toLocaleString('en-US');
  const mixed = !r.allActual && r.list.some(x => x.actual != null);

  const win = el('div', { className: 'meter' },
    el('div', { className: 'top' }, el('span', { textContent: t(r.allActual ? 'cheapestReal' : mixed ? 'cheapestMix' : 'cheapestEst') }),
      el('span', { textContent: t('trip', { km: route.km.toFixed(1), min: q.min }) })),
    el('div', { className: 'who', textContent: PLATFORMS[best.id].name }),
    el('div', { className: 'fare' }, el('small', { textContent: city.symbol }), Math.round(best.price).toLocaleString('en-US')));
  if (next) win.append(el('p', { textContent: r.gap ? t(r.allActual ? 'saveReal' : 'save', { p: PLATFORMS[next.id].name, x: money(r.gap) }) : t('same') }));
  if (r.close) win.append(el('p', { textContent: t('close') }));
  win.append(openLink(best.id, 'go'), openHint(best.id));

  const rides = r.list.map(x => {
    const p = PLATFORMS[x.id], inp = el('input', { id: 'actual-' + x.id, type: 'number', inputMode: 'decimal', min: 1, placeholder: t('enter'), value: x.actual ?? '' });
    inp.setAttribute('aria-label', `${p.name} ${t('enter')}`);
    inp.onchange = () => { actual[x.id] = +inp.value; render(); };
    inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
    const card = el('div', { className: 'ride' },
      el('div', { className: 'row' }, el('span', { className: 'name', textContent: p.name }), el('span', { className: 'price', textContent: money(x.price) })),
      el('div', { className: 'row sub' }, el('span', { textContent: x.service }), el('span', { textContent: t(x.actual != null ? 'realTag' : 'est') })),
      el('div', { className: 'sub', textContent: x.actual != null ? '' : t('range', { a: money(x.low), b: money(x.high) }) + ' · ' + t(x.confidence) }),
      el('div', { className: 'act' }, el('label', {}, city.symbol, inp), openLink(x.id, 'open')));
    if (x.id !== best.id) card.append(openHint(x.id));
    if (x.note) card.append(el('p', { className: 'hint', textContent: t(x.note) }));
    card.style.setProperty('--c', p.color); return card;
  });
  const taxi = el('div', { className: 'ride' },
    el('div', { className: 'row' }, el('b', { textContent: t('taxiRef') }), el('span', { className: 'price', textContent: money(q.taxi.mid) })),
    el('div', { className: 'sub', textContent: t('range', { a: money(q.taxi.low), b: money(q.taxi.high) }) + (q.taxi.mid < best.price ? ' · ' + t('taxiCheaper') : '') }));
  const off = q.unavailable.map(u => el('div', { className: 'ride off', textContent: t(u.reason) }));

  const src = el('p', { textContent: t('source') + ' ' });
  const links = [...q.rides.map(x => [PLATFORMS[x.id].name, x.source]), ['Taxi', q.taxi.source]];
  links.forEach(([n, href], i) => src.append(i ? ' · ' : '', el('a', { href, target: '_blank', rel: 'noopener', textContent: n })));
  const sep = lang === 'zh-Hant' || lang === 'ja' ? '' : ' ';
  const foot = el('div', { className: 'foot' }, el('p', { textContent: [t('disclaimer'), city.tolls && t('tolls'), q.extra && t('extra', { x: money(q.extra) })].filter(Boolean).join(sep) }), src);
  box.replaceChildren(win, ...rides, taxi, ...off, foot);
}

function applyLang() {
  document.documentElement.lang = lang; document.title = t('title');
  document.querySelectorAll('[data-t]').forEach(n => n.textContent = t(n.dataset.t));
  document.querySelectorAll('[data-ph]').forEach(n => n.placeholder = t(n.dataset.ph));
  document.querySelectorAll('[data-label]').forEach(n => { n.setAttribute('aria-label', t(n.dataset.label)); n.title = t(n.dataset.label); });
  for (const s of ['from', 'to']) $('#' + s).value = nameOf(pts[s]);
  $('#lang').setAttribute('aria-label', t('lang'));
  msg(msgKey); renderTraffic(); render();
}
$('#lang').append(...Object.entries(LANGS).map(([k, v]) => el('option', { value: k, textContent: v })));
$('#lang').value = lang;
$('#lang').onchange = e => { lang = e.target.value; try { localStorage.setItem('lang', lang); } catch {} finish(); applyLang(); };

// ---------- 安裝 ----------
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
$('#install').hidden = !!standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => $('#install').hidden = true);
$('#install').onclick = () => {
  if (installEvt) { installEvt.prompt(); installEvt = null; return; }
  $('#dlg p').textContent = t(/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'iosHelp' : 'otherHelp'); $('#dlg').showModal();
};
$('#dlg button').onclick = () => $('#dlg').close();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

map.setView(home().center, 12);
applyLang();
