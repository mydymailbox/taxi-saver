import { CITIES, PLATFORMS, appUrl, storeUrl } from './cities.js?v=6';
import { cityAt, localTime, autoTraffic, quote, rank, haversineKm } from './fare.js?v=6';
import { LANGS, dict, pickLang, tr } from './i18n.js?v=6';
import { display } from './search.js?v=6';
import { metres, round6, photonLabel, pickAddress } from './geo.js?v=6';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const icon = id => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + id); n.append(u); return n; };
const langIdx = () => Object.keys(LANGS).indexOf(lang);

let lang = pickLang();
const t = (k, v) => tr(lang, k, v);
const pts = { from: null, to: null };   // {lat, lon, name, key?, place?, acc?}
let route = null, traffic = 'auto', actual = {}, side = 'from', routeSeq = 0, searchSeq = 0, opts = [], active = -1, installEvt = null, msgKey = null, busy = false;
let gps = null, chosen = null, picking = null, opened = null;   // gps：最近一次定位 {lat, lon, acc, at}

// ---------- 地圖 ----------
const map = L.map('map', { zoomControl: false }).setView(CITIES[0].center, 12);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
map.attributionControl.setPrefix(false).setPosition('topright');
const marks = {}; let line = null;
map.on('click', e => {
  if (picking) return map.panTo(e.latlng);
  const s = !pts.from ? 'from' : !pts.to ? 'to' : side;
  finish(); startPick(s, { lat: e.latlng.lat, lon: e.latlng.lng });
});

const wide = matchMedia('(min-width:860px)');
// 只在沒被面板蓋住的範圍內顯示
function show(points, maxZoom) {
  const h = map.getSize().y, main = $('main').offsetTop;
  const cover = wide.matches ? 40 : Math.max(h - main, 0) + 24;
  map.fitBounds(L.latLngBounds(points), { paddingTopLeft: [40, wide.matches ? 40 : 84], paddingBottomRight: [40, Math.min(cover, h - 150)], maxZoom, animate: false });
}
function drawMap() {
  for (const s of ['from', 'to']) {
    marks[s]?.remove(); marks[s] = null;
    if (pts[s] && picking !== s) marks[s] = L.marker([pts[s].lat, pts[s].lon], { icon: L.divIcon({ className: 'pin ' + s, iconSize: [22, 22] }), keyboard: false })
      .on('click', () => { if (!picking) startPick(s); }).addTo(map);
  }
  line?.remove(); line = null;
  if (picking) return;
  if (route?.coords) line = L.polyline(route.coords, { color: '#0B63CE', weight: 5, opacity: .9 }).addTo(map);
  const p = ['from', 'to'].filter(s => pts[s]).map(s => [pts[s].lat, pts[s].lon]);
  if (p.length === 2) show([...p, ...(route?.coords || [])], 16);
  else if (p.length) show(p, 16);
  else show([home().center], 12);
}

// ---------- 地圖選點：全螢幕地圖，圖釘固定在中央 ----------
let pickPoint = null, pickTimer, pickSeq = 0, circle = null;
function startPick(s, at) {
  picking = s; side = s;
  document.body.classList.add('picking'); $('#pick').hidden = false;
  $('#ptitle').textContent = t('dragMap'); $('#pok').textContent = t(s === 'from' ? 'okFrom' : 'okTo');
  map.invalidateSize({ animate: false }); drawMap();
  const p = at || pts[s];
  // 已有名稱的點先沿用；地圖真的移動過才重新查地址
  pickPoint = !at && pts[s] ? pts[s] : null;
  const c = p || pts[s === 'from' ? 'to' : 'from'] || { lat: home().center[0], lon: home().center[1] };
  map.setView([c.lat, c.lon], p ? 18 : pts.from || pts.to ? 15 : 13, { animate: false });
  if (gps && s === 'from') circle = L.circle([gps.lat, gps.lon], { radius: gps.acc, color: '#0B63CE', weight: 1, fillOpacity: .12, interactive: false }).addTo(map);
  $('#stage').style.setProperty('--card', $('#pick').offsetHeight + 'px');
  if (!pickPoint) moved(); else if (pickPoint === pts[s]) showPick();
}
function showPick() {
  const p = pickPoint;
  $('#pname').textContent = p ? nameOf(p) : t('finding');
  $('#psub').textContent = !p ? '' : p.near ? t('near', { p: p.near }) : p.sub || '';
  $('#stage').style.setProperty('--card', $('#pick').offsetHeight + 'px');
}
// 相差不到 1 公尺視為沒有移動（縮放時中心會有微小誤差）
function moved() {
  if (!picking) return;
  const c = map.getCenter(), at = { lat: c.lat, lon: c.lng };
  if (pickPoint && metres(pickPoint, at) < 1) return;
  const p = pickPoint = round6({ ...at, key: 'pinned' }), seq = ++pickSeq;
  $('#pname').textContent = t('finding'); $('#psub').textContent = '';
  clearTimeout(pickTimer);
  pickTimer = setTimeout(async () => { await lookup(p); if (seq === pickSeq && pickPoint === p && picking) showPick(); }, 450);
}
map.on('moveend', moved);
function endPick(save) {
  const s = picking, p = pickPoint; if (!s) return;
  picking = null; pickPoint = null; pickSeq++; clearTimeout(pickTimer); circle?.remove(); circle = null;
  document.body.classList.remove('picking'); $('#pick').hidden = true; scrollTo(0, 0);
  map.invalidateSize({ animate: false });
  if (save && p && p !== pts[s]) setPoint(s, p, !p.name); else drawMap();
}
$('#pok').onclick = () => endPick(true);
$('#pback').onclick = () => endPick(false);
$('#zin').onclick = () => map.setZoomAround(map.getCenter(), map.getZoom() + 1);
$('#zout').onclick = () => map.setZoomAround(map.getCenter(), map.getZoom() - 1);
$('#here').onclick = async () => { const g = await locate($('#here')); if (g && picking) map.setView([g.lat, g.lon], 18, { animate: false }); };
addEventListener('keydown', e => { if (e.key === 'Escape' && picking) endPick(false); });

// ---------- 地點 ----------
const nameOf = p => !p ? '' : p.place ? p.place[langIdx()] : p.name || t(p.key || 'pinned');

function setPoint(s, p, reverse) {
  pts[s] = p = p && round6(p); route = null; actual = {}; chosen = null; msg(null);
  side = s === 'from' ? 'to' : s;
  $('#' + s).value = nameOf(p);
  drawMap(); updateRoute();
  if (p && reverse) lookup(p).then(() => {
    if (pts[s] !== p) return;
    if (document.activeElement !== $('#' + s)) $('#' + s).value = nameOf(p);
    if (document.activeElement?.closest('.act')) return;
    render();
  });
}

async function getJSON(url, ms = 9000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const photonLang = () => lang === 'en' ? '&lang=en' : '';
// 補上地址文字；座標維持使用者選的位置，不跟著地址移動
async function lookup(p) {
  try {
    const d = await getJSON(`https://photon.komoot.io/reverse?lat=${p.lat}&lon=${p.lon}&limit=15&radius=0.3&layer=house&layer=street${photonLang()}`);
    const a = pickAddress(d.features, p);
    if (a) Object.assign(p, a);
  } catch { /* 查不到就維持「地圖上的點」 */ }
}

// 連續定位數秒，取誤差最小的一筆
function locate(btn) {
  if (!navigator.geolocation) { toast(t('geoFail')); return Promise.resolve(null); }
  btn.disabled = true; btn.classList.add('wait');
  return new Promise(done => {
    let best = null, id = null, timer = null, over = false;
    const end = err => {
      if (over) return; over = true;
      if (id != null) navigator.geolocation.clearWatch(id);
      clearTimeout(timer); btn.disabled = false; btn.classList.remove('wait');
      if (best) gps = best; else toast(t(err?.code === 1 ? 'geoDenied' : 'geoFail'));
      done(best);
    };
    timer = setTimeout(end, 15000);
    id = navigator.geolocation.watchPosition(g => {
      const c = g.coords;
      if (!best) { clearTimeout(timer); timer = setTimeout(end, 5000); }
      if (!best || c.accuracy < best.acc) best = { lat: c.latitude, lon: c.longitude, acc: Math.round(c.accuracy), at: Date.now() };
      if (best.acc <= 15) end();
    }, e => { if (e.code === 1 || !best) end(e); }, { enableHighAccuracy: true, timeout: 14000, maximumAge: 0 });
    if (over) navigator.geolocation.clearWatch(id);
  });
}
async function useHere(btn = $('#locate'), s = 'from') {
  const g = await locate(btn); if (!g) return;
  finish(); setPoint(s, { lat: g.lat, lon: g.lon, key: 'myPos', acc: g.acc }, true);
  // 誤差太大時直接請使用者對準，避免叫車到錯的地方
  if (g.acc > 50) { startPick(s); toast(t('weakGps', { m: g.acc })); }
}
$('#locate').onclick = () => useHere();
$('#swap').onclick = () => {
  finish(); [pts.from, pts.to] = [pts.to, pts.from]; route = null; actual = {}; chosen = null; msg(null);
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
  const ul = $('#list'), s = side; ul.replaceChildren();
  $('#sback span').textContent = t(s);
  const act = (ic, text, fn) => { const li = el('li', { className: 'do', onclick: fn, tabIndex: 0 }, icon(ic), el('span', {}, text)); li.setAttribute('role', 'button'); li.onkeydown = e => { if (e.key === 'Enter') fn(); }; return li; };
  ul.append(act('locate', t('locate'), () => useHere($('#locate'), s)), act('map', t('pickMap'), () => { finish(); startPick(s); }));
  if (head) ul.append(el('li', { className: 'head', textContent: head }));
  items.forEach((o, i) => {
    const txt = el('span', {}, o.label), li = el('li', { id: 'o' + i }, icon(o.recent ? 'clock' : 'pin'), txt); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
    if (o.sub) txt.append(el('small', { textContent: o.sub }));
    const ref = s === 'to' ? pts.from || gps : gps;
    if (o.point && ref) li.append(el('em', { textContent: dist(metres(ref, o.point)) }));
    li.onmousedown = e => e.preventDefault(); li.onclick = () => choose(o); ul.append(li);
  });
  if (note) ul.append(el('li', { className: 'note', textContent: note }));
  ul.hidden = false; $('#' + side).setAttribute('aria-expanded', 'true');
}
const dist = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km';
function choose(o) { if (o.run) return o.run(); const s = side; if (!o.point.place) remember(o); setPoint(s, o.point); finish(); }
// 最近選過的地點只存在這支手機
function recent() { try { return JSON.parse(localStorage.getItem('recent') || '[]').filter(o => Number.isFinite(o.point?.lat) && Number.isFinite(o.point?.lon) && typeof o.label === 'string'); } catch { return []; } }
function remember({ label, sub, point }) {
  try { localStorage.setItem('recent', JSON.stringify([{ label, sub, point: { lat: point.lat, lon: point.lon, name: point.name, app: point.app }, recent: true }, ...recent().filter(o => o.label !== label || o.sub !== sub)].slice(0, 5))); } catch {}
}
const starters = () => [...recent(), ...local('')];
// 離開搜尋：收起清單，把沒選定的文字還原
function finish() {
  const was = document.body.classList.contains('searching');
  closeList(); clearTimeout(finish.h); document.body.classList.remove('searching');
  for (const s of ['from', 'to']) { $('#' + s).value = nameOf(pts[s]); $('#' + s).blur(); }
  if (was) drawMap();
}
$('#sback').onclick = finish;
const local = q => {
  const cs = q ? CITIES : [home()], n = q.toLowerCase();
  return cs.flatMap(c => c.places).filter(p => !q || p.slice(0, 4).some(x => x.toLowerCase().includes(n)))
    .map(p => ({ label: p[langIdx()], point: { lat: p[4], lon: p[5], place: p } }));
};
// 離線索引在背景執行緒搜尋；第一次點搜尋欄時才下載
let worker, jobs = new Map(), jobId = 0;
function ask(q) {
  const c = home(), ref = pts.from || gps || { lat: c.center[0], lon: c.center[1] };
  if (!worker) {
    try { worker = new Worker('worker.js?v=6', { type: 'module' }); } catch { return Promise.resolve({ list: [], en: '' }); }
    worker.onmessage = e => { jobs.get(e.data.id)?.(e.data); jobs.delete(e.data.id); };
    worker.onerror = () => { for (const f of jobs.values()) f({ list: [], en: '' }); jobs.clear(); };
  }
  return new Promise(done => {
    const id = ++jobId; jobs.set(id, done);
    worker.postMessage({ id, city: c.id, q, near: { lat: ref.lat, lon: ref.lon }, extra: c.places.map(p => [p.slice(0, 4).join('|'), p[4] * 1e5, p[5] * 1e5, 9]) });
  });
}
function fromIndex(r) {
  const d = display(r.names, lang), c = home(), place = r.kind === 9 && c.places.find(p => Math.abs(p[4] - r.lat) < 1e-6 && Math.abs(p[5] - r.lon) < 1e-6);
  return { label: d.label, sub: d.other, point: place ? { lat: r.lat, lon: r.lon, place } : { lat: r.lat, lon: r.lon, name: d.label, app: c.id === 'bkk' ? d.latin : r.names[0] } };
}
async function online(q) {
  const ref = pts.from || gps, [lat, lon] = ref ? [ref.lat, ref.lon] : home().center;
  // 只找城市周邊約 150 公里，避免跳出外國同名地點
  const { box: [s, w, n, e] } = home(), bbox = [w - 1, s - 1.2, e + 1, n + 1.2].map(x => x.toFixed(2)).join(',');
  const d = await getJSON(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lat=${lat}&lon=${lon}&bbox=${bbox}${photonLang()}`);
  return d.features.map(f => { const l = photonLabel(f), [x, y] = f.geometry.coordinates; return { label: l.name, sub: l.sub, point: { lat: y, lon: x, name: l.name } }; });
}
async function search(q) {
  const seq = ++searchSeq, live = () => seq === searchSeq;
  let mine = [], net = [], done = false, fail = false;
  const draw = () => {
    if (!live()) return;
    const all = [];
    for (const o of [...mine, ...net]) if (o.label && !all.some(x => x.label === o.label && metres(x.point, o.point) < 400)) all.push(o);
    if (!done) return showList(all, t('searching'));
    if (fail && !navigator.onLine) return showList(all, t('offline'));
    if (fail && !all.length) return showList([{ label: t('searchAlt', { q }), run: () => searchAlt(q) }]);
    showList(all.slice(0, 14), all.length ? '' : t('noResult'));
  };
  const idx = ask(q).then(r => { mine = r.list.map(fromIndex); draw(); return r; });
  const web = online(q).then(l => { net = l; }, () => { fail = true; });
  const [r] = await Promise.all([idx, web]);
  // 原文找不到時，改用轉成英文的名稱再查一次
  if (live() && !net.length && r.en && !fail) await online(r.en).then(l => { net = l; }, () => {});
  done = true; draw();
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
    ask('');
    if (side !== s || $('#list').hidden) { side = s; inp.select(); showList(starters(), '', t(recent().length ? 'recentPop' : 'popular')); }
    // 等點擊事件結束再改版面，避免 iOS 點到位移後的元素
    clearTimeout(finish.h); finish.h = setTimeout(() => { document.body.classList.add('searching'); scrollTo(0, 0); }, 80);
  };
  inp.oninput = () => {
    clearTimeout(timer); searchSeq++; const q = inp.value.trim();
    if (!q) { if (pts[s]) { pts[s] = null; route = null; actual = {}; chosen = null; routeSeq++; busy = false; msg(null); drawMap(); render(); } return showList(starters(), '', t(recent().length ? 'recentPop' : 'popular')); }
    if ($('#list li.head')) showList(local(q).slice(0, 4), t('searching'));
    if (q.length > 1) timer = setTimeout(() => search(q), 300); else showList(local(q));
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
document.addEventListener('pointerdown', e => { if (!$('#list').hidden && wide.matches && !$('#form').contains(e.target) && !$('#map').contains(e.target)) finish(); });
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
  let r, snap;
  try {
    const d = await getJSON(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=simplified&geometries=geojson`);
    snap = d.waypoints?.map(w => w.distance);
    r = { km: d.routes[0].distance / 1000, min: d.routes[0].duration / 60, coords: d.routes[0].geometry.coordinates.map(([x, y]) => [y, x]) };
  } catch (e) {
    r = /HTTP 400/.test(e.message) ? null : { km: line * 1.35, min: line * 1.35 / 35 * 60, rough: true };
  }
  if (seq !== routeSeq) return;
  if (r && snap) r.snap = snap;
  busy = false; route = r; document.body.classList.toggle('priced', !!r);
  msg(!r ? 'noRoute' : r.rough ? 'roughTrip' : null);
  drawMap(); render();
}

// ---------- 畫面 ----------
function msg(key) { msgKey = key; $('#msg').hidden = !key; $('#msg').textContent = key ? t(key) : ''; }
function toast(s) { const n = $('#toast'); n.textContent = s; n.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => n.hidden = true, 3500); }

const os = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios'
  : /Android/.test(navigator.userAgent) ? 'android' : 'desktop';

// 給叫車 App 的名稱：常用地點用當地 App 找得到的寫法，沒有地址就給座標，不傳「我的位置」
const appName = p => p.place ? p.place[p.lat > 20 ? 0 : 1] : p.app || p.name || `${p.lat}, ${p.lon}`;

// 用真正的連結而不是程式跳轉，手機瀏覽器才會穩定地開啟 App
function openLink(id, className) {
  const p = PLATFORMS[id], a = { ...pts.from, name: appName(pts.from) }, b = { ...pts.to, name: appName(pts.to) };
  const n = el('a', { className, href: appUrl(p, a, b, os), textContent: t('open', { p: p.name }) });
  if (p.link || os === 'desktop') { n.target = '_blank'; n.rel = 'noopener'; }
  // Bolt 只收目的地：上車點不同時，改複製上車點讓使用者貼上
  const far = p.fills === 'to' && !samePickup();
  if (!p.link) n.onclick = () => { opened = id; navigator.clipboard?.writeText(far ? a.name : b.name).then(() => toast(t(far ? 'copiedFrom' : 'copied'))).catch(() => {}); };
  else n.onclick = () => { opened = id; };
  return n;
}
const fresh = () => gps && Date.now() - gps.at < 3e5;
const gap = () => fresh() ? metres(gps, pts.from) : null;
const samePickup = () => { const g = gap(); return g != null && g <= 100; };
// 從叫車 App 回來時，直接打開填價格的欄位
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !opened || !route) return;
  chosen = opened; opened = null; render(); toast(t('backAsk'));
});

function openHint(id) {
  const p = PLATFORMS[id], phone = p.link || os !== 'desktop', g = gap();
  let key = p.fills === 'both' ? 'fillBoth' : 'fillTo', v = { p: p.name }, warn = false;
  if (p.fills === 'to' && g != null) { key = g <= 100 ? 'fillSame' : 'fillFar'; warn = g > 100; v.x = dist(Math.max(g, 10)); }
  const n = el('p', { className: 'hint' + (phone && warn ? ' warn' : ''), textContent: phone ? t(key, v) : t('phoneOnly') });
  if (!p.link && os !== 'desktop') n.append(' ', el('a', { href: storeUrl(p, os), target: '_blank', rel: 'noopener', textContent: t('store') }));
  return n;
}

function renderTraffic() {
  $('#traffic .seg').replaceChildren(...['auto', 'quiet', 'normal', 'peak'].map(k => {
    const b = el('button', { type: 'button', textContent: t(k), onclick: () => { traffic = k; renderTraffic(); render(); } });
    b.setAttribute('aria-pressed', traffic === k); return b;
  }));
}

// 已選好的點可以再對準；定位誤差也寫在這裡
function renderTune() {
  const box = $('#tune'); box.replaceChildren();
  for (const s of ['from', 'to']) if (pts[s]) box.append(el('button', { type: 'button', onclick: () => startPick(s), textContent: t(s === 'from' ? 'tuneFrom' : 'tuneTo') + (s === 'from' && pts.from.acc ? ` (±${pts.from.acc} m)` : '') }));
  box.hidden = !box.children.length;
}

function render() {
  const box = $('#result'); renderTune();
  $('#traffic').hidden = !route; $('#foot').replaceChildren();
  document.body.classList.toggle('priced', !!route || busy);
  if (!route) {
    const need = !pts.to ? 'to' : !pts.from ? 'from' : null;
    if (busy) return box.replaceChildren(el('p', { className: 'lead', textContent: t('calc') }), el('div', { className: 'load' }), el('div', { className: 'load' }));
    if (!need) return box.replaceChildren();
    // 不用打字也能選：直接列出最近和常用地點
    box.replaceChildren(el('p', { className: 'lead', textContent: t(pts.to ? 'needFrom' : 'start') }), el('h2', { textContent: t(recent().length ? 'recentPop' : 'popular') }),
      el('ul', { className: 'places' }, ...starters().map(o => el('li', {}, el('button', { type: 'button', onclick: () => { setPoint(need, o.point); scrollTo(0, 0); } }, icon(o.recent ? 'clock' : 'pin'), el('span', {}, o.label, o.sub ? el('span', { className: 'sub', textContent: o.sub }) : ''))))));
    return;
  }
  const city = cityAt(pts.from), level = traffic === 'auto' ? autoTraffic(localTime(city.tz)) : traffic;
  const q = quote(city, route.km, route.min, level), r = rank(q.rides, actual), best = r.list[0], next = r.list[1];
  const money = n => city.symbol + Math.round(n).toLocaleString('en-US');
  const mixed = !r.allActual && r.list.some(x => x.actual != null), sel = r.list.find(x => x.id === chosen) || best;

  const sum = el('div', { className: 'sum' }, el('b', { textContent: t('choose') }), el('span', { textContent: t('trip', { km: route.km.toFixed(1), min: q.min }) }));
  const rides = r.list.map(x => {
    const p = PLATFORMS[x.id], on = x === sel, tag = x !== best ? t(x.actual != null ? 'realTag' : 'est') : t(r.allActual ? 'cheapestReal' : mixed ? 'cheapestMix' : 'cheapestEst');
    const head = el('button', { type: 'button', className: 'pickride', onclick: () => { chosen = x.id; render(); } },
      el('span', { className: 'logo', textContent: p.name[0] }),
      el('span', {}, el('span', { className: 'name', textContent: p.name }), el('span', { className: 'sub', textContent: x === best && next ? (r.gap ? t(r.allActual ? 'saveReal' : 'save', { p: PLATFORMS[next.id].name, x: money(r.gap) }) : t('same')) : x.service })),
      el('span', { className: 'price' }, money(x.price), el('small', { className: x === best ? 'save' : '', textContent: tag })));
    head.setAttribute('aria-pressed', on);
    const card = el('div', { className: 'ride' + (on ? ' on' : '') }, head); card.dataset.id = x.id;
    card.style.setProperty('--c', p.color);
    return card;
  });
  // 選定平台的細節與實際價格欄，放在「開啟」按鈕下方
  const p = PLATFORMS[sel.id], inp = el('input', { id: 'actual-' + sel.id, type: 'number', inputMode: 'decimal', min: 1, placeholder: t('enter', { p: p.name }), value: sel.actual ?? '' });
  inp.setAttribute('aria-label', t('enter', { p: p.name }));
  inp.onchange = () => { actual[sel.id] = +inp.value; chosen = null; render(); };
  inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
  const more = el('div', { className: 'more' }, el('label', { className: 'act' }, city.symbol, inp));
  if (sel.actual == null) more.append(el('p', { textContent: `${sel.service} · ${t('range', { a: money(sel.low), b: money(sel.high) })} · ${t(sel.confidence)}` }));
  if (sel.note) more.append(el('p', { textContent: t(sel.note) }));
  const kids = [sum, ...rides];
  if (r.close) kids.push(el('p', { className: 'hint', textContent: t('close') }));
  kids.push(openLink(sel.id, 'go'), openHint(sel.id), more);
  // 選的點離車道太遠，司機可能停在別條路
  const off = route.snap && [['from', route.snap[0]], ['to', route.snap[1]]].find(([s, d]) => d > 80 && !pts[s].place);
  if (off) kids.push(el('p', { className: 'hint warn', textContent: t('offRoad', { p: t(off[0]), x: dist(off[1]) }) }));
  kids.push(el('div', { className: 'plain' }, el('span', {}, el('b', { textContent: t('taxiRef') }), el('span', { className: 'sub', textContent: t('range', { a: money(q.taxi.low), b: money(q.taxi.high) }) + (q.taxi.mid < best.price ? ' · ' + t('taxiCheaper') : '') })), el('span', { className: 'price', textContent: money(q.taxi.mid) })));
  box.replaceChildren(...kids);

  const src = el('p', { textContent: t('source') + ' ' });
  const links = [...q.rides.map(x => [PLATFORMS[x.id].name, x.source]), ['Taxi', q.taxi.source]];
  links.forEach(([n, href], i) => src.append(i ? ' · ' : '', el('a', { href, target: '_blank', rel: 'noopener', textContent: n })));
  src.append(el('br'), '© OpenStreetMap contributors · Overture Maps Foundation');
  const sep = lang === 'zh-Hant' || lang === 'ja' ? '' : ' ';
  $('#foot').append(el('p', { textContent: [t('disclaimer'), city.tolls && t('tolls'), q.extra && t('extra', { x: money(q.extra) }), ...q.unavailable.map(u => t(u.reason) + (sep ? '.' : '。'))].filter(Boolean).join(sep) }), src);
}

function applyLang() {
  document.documentElement.lang = lang; document.title = t('title');
  document.querySelectorAll('[data-t]').forEach(n => n.textContent = t(n.dataset.t));
  document.querySelectorAll('[data-ph]').forEach(n => n.placeholder = t(n.dataset.ph));
  document.querySelectorAll('[data-label]').forEach(n => { n.setAttribute('aria-label', t(n.dataset.label)); n.title = t(n.dataset.label); });
  for (const s of ['from', 'to']) $('#' + s).value = nameOf(pts[s]);
    msg(msgKey); renderTraffic(); render();
}
$('#lang').append(...Object.entries(LANGS).map(([k, v]) => el('option', { value: k, textContent: v })));
$('#lang').value = lang;
$('#lang').onchange = e => { lang = e.target.value; try { localStorage.setItem('lang', lang); } catch {} finish(); applyLang(); };

// ---------- 設定與安裝 ----------
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
$('#inst').hidden = !!standalone;
$('#menu').onclick = () => $('#dlg').showModal();
$('#close').onclick = () => $('#dlg').close();
$('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close(); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => $('#inst').hidden = true);
$('#install').onclick = () => {
  if (installEvt) { installEvt.prompt(); installEvt = null; return; }
  const p = $('#inst p'); p.textContent = t(os === 'ios' ? 'iosHelp' : 'otherHelp'); p.hidden = false;
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

applyLang(); drawMap();
// 之前已允許定位就直接帶入上車點；沒允許過則等使用者按按鈕，不主動跳出詢問
navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted' && !pts.from) return locate($('#locate')).then(g => { if (g && !pts.from && !picking && !document.body.classList.contains('searching')) { setPoint('from', { lat: g.lat, lon: g.lon, key: 'myPos', acc: g.acc }, true); } }); }).catch(() => {});
