import { CITIES, PLATFORMS, appUrl, storeUrl } from './cities.js?v=9';
import { cityAt, localTime, autoTraffic, quote, rank, haversineKm, usable, parseCoupons } from './fare.js?v=9';
import { LANGS, dict, pickLang, tr } from './i18n.js?v=9';
import { display } from './search.js?v=9';
import { metres, round6, photonLabel, pickAddress } from './geo.js?v=9';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null && k !== false)); return n; };
const icon = id => { const ns = 'http://www.w3.org/2000/svg', n = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use'); u.setAttribute('href', '#i-' + id); n.append(u); return n; };
const langIdx = () => Object.keys(LANGS).indexOf(lang);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

let lang = pickLang();
const t = (k, v) => tr(lang, k, v);
const pts = { from: null, to: null };   // {lat, lon, name, key?, place?, acc?}
let route = null, traffic = 'auto', actual = {}, side = 'to', routeSeq = 0, searchSeq = 0, opts = [], active = -1, installEvt = null, msgKey = null, busy = false;
let gps = null, chosen = null, picking = null, opened = null, saving = null;   // saving：正在設定「住家」或「公司」
const os = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios'
  : /Android/.test(navigator.userAgent) ? 'android' : 'desktop';
const standalone = !!(matchMedia('(display-mode: standalone)').matches || navigator.standalone);
document.body.classList.toggle('standalone', standalone);
const wide = matchMedia('(min-width:860px)');

// ---------- 畫面切換：每個畫面都是一筆瀏覽紀錄，iPhone 從左緣滑動就能返回 ----------
let view = 'home', base = 'home';
function apply(v) {
  if (v === 'result' && !(pts.from && pts.to)) { v = 'home'; history.replaceState({ v }, ''); }
  const prev = view; view = v;
  if (v === 'home' || v === 'result') base = v;
  if (prev === 'pick' && v !== 'pick') closePick();
  if (prev === 'search' && v !== 'search') closeSearch();
  if (v !== 'search' && v !== 'pick') saving = null;
  if (v === 'home') { pts.to = null; pendingTo = null; route = null; actual = {}; chosen = null; busy = false; routeSeq++; msg(null); }
  document.body.dataset.view = v; document.body.dataset.base = base;
  if ($('#dlg').open) $('#dlg').close();
  if (v === 'home' || v === 'result') { snap('mid', prev === v); render(); drawMap(); }
  if (v === 'settings') renderSettings();
  if (v === 'coupons') renderCoupons();
}
function go(v, replace) { history[replace ? 'replaceState' : 'pushState']({ v }, ''); apply(v); }
const back = () => history.back();
addEventListener('popstate', e => { const v = e.state?.v || 'home'; if (v === 'search' || v === 'pick') { history.replaceState({ v: base }, ''); return apply(base); } apply(v); });
document.querySelectorAll('[data-back]').forEach(b => b.onclick = back);

// 選完一個點：兩點齊全就看價格，還缺就接著問下一個
function settle() {
  if (pts.from && pts.to) return base === 'result' ? back() : go('result', true);
  if (!pts.from) return askFrom();
  back();
}
async function askFrom() {
  if (view !== 'home') go('home', true);
  const to = settle.to; if (to) pts.to = to;
  toast(t('locating'), 15000);
  const g = await locate();
  if (view !== 'home') return;
  if (to) pts.to = to;
  if (!g) { side = 'from'; pendingTo = to; return openSearch('from'); }
  hideToast(); here(g); if (to) setPoint('to', to);
  go('result'); if (g.acc > 50) { openPick('from'); toast(t('weakGps', { m: g.acc })); }
}
let pendingTo = null;

// ---------- 可拖曳的面板 ----------
const sheet = $('#sheet'), body = $('#sbody');
let level = 'mid', y = 0;
const stops = () => ({ mid: Math.round(innerHeight * (base !== 'result' ? .36 : innerHeight < 600 ? .27 : .34)), full: 8, low: Math.round(innerHeight * .66) });
function snap(to, still) {
  level = to; if (wide.matches) { sheet.style.transform = ''; return; }
  y = stops()[to]; sheet.classList.toggle('still', !!still); sheet.style.transform = `translateY(${y}px)`;
  body.classList.toggle('scroll', to === 'full'); if (to !== 'full') body.scrollTop = 0;
  $('#grab').setAttribute('aria-expanded', to === 'full');
}
$('#grab').onclick = () => snap(level === 'full' ? 'mid' : 'full');
addEventListener('resize', () => { if (view === 'home' || view === 'result') snap(level, true); });
{
  let y0 = 0, x0 = 0, start = 0, drag = null, last = 0, speed = 0, at = 0;
  sheet.addEventListener('touchstart', e => { if (wide.matches || e.touches.length > 1) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; start = y; drag = null; last = y0; at = e.timeStamp; speed = 0; }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (wide.matches || e.touches.length > 1) return;
    const cy = e.touches[0].clientY, dy = cy - y0, dx = e.touches[0].clientX - x0;
    if (drag == null) {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      // 展開後交給內容捲動；捲到頂再往下拉才收起
      drag = Math.abs(dy) > Math.abs(dx) && (level !== 'full' || (dy > 0 && body.scrollTop <= 0) || !body.contains(e.target));
      if (drag) sheet.classList.add('still');
    }
    if (!drag) return;
    if (e.cancelable) e.preventDefault();
    speed = (cy - last) / Math.max(1, e.timeStamp - at); last = cy; at = e.timeStamp;
    y = Math.max(8, start + dy); sheet.style.transform = `translateY(${y}px)`;
  }, { passive: false });
  const end = () => {
    if (!drag) return; drag = null;
    const s = stops(), aim = y + speed * 180;
    snap(Object.keys(s).sort((a, b) => Math.abs(s[a] - aim) - Math.abs(s[b] - aim))[0]);
  };
  sheet.addEventListener('touchend', end); sheet.addEventListener('touchcancel', end);
}

// 用鍵盤或朗讀功能移到面板下方的項目時，自動展開
body.addEventListener('focusin', e => { if (!wide.matches && level !== 'full' && e.target.matches(':focus-visible') && e.target.getBoundingClientRect().bottom > innerHeight) snap('full'); });

// ---------- 地圖 ----------
const map = L.map('map', { zoomControl: false }).setView(CITIES[0].center, 12);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
map.attributionControl.setPrefix(false).setPosition('topright');
const marks = {}; let line = null;
map.on('click', e => {
  if (picking) return map.panTo(e.latlng);
  if (view === 'home') openPick('to', { lat: e.latlng.lat, lon: e.latlng.lng });
});
// 只在沒被面板蓋住的範圍內顯示
function show(points, maxZoom) {
  const h = map.getSize().y, cover = wide.matches ? 40 : h - stops().mid + 20, top = wide.matches ? 40 : base === 'result' ? 128 : 74;
  map.fitBounds(L.latLngBounds(points), { paddingTopLeft: [40, Math.min(top, h - cover - 60)], paddingBottomRight: [40, cover], maxZoom, animate: false });
}
function drawMap() {
  for (const s of ['from', 'to']) {
    marks[s]?.remove(); marks[s] = null;
    if (pts[s] && picking !== s && !saving) marks[s] = L.marker([pts[s].lat, pts[s].lon], { icon: L.divIcon({ className: 'pin ' + s, iconSize: [22, 22] }), keyboard: false })
      .on('click', () => { if (!picking) openPick(s); }).addTo(map);
  }
  line?.remove(); line = null;
  if (picking) return;
  if (route?.coords) line = L.polyline(route.coords, { color: '#0B63CE', weight: 5, opacity: .9 }).addTo(map);
  const p = ['from', 'to'].filter(s => pts[s]).map(s => [pts[s].lat, pts[s].lon]);
  if (p.length === 2) show([...p, ...(route?.coords || [])], 16);
  else if (p.length) show(p, 16);
  else show([city().center], 12);
}

// ---------- 地圖選點：全螢幕地圖，圖釘固定在中央 ----------
let pickPoint = null, pickTimer, pickSeq = 0, circle = null;
function openPick(s, at) {
  picking = s; side = s; go('pick', view === 'search');
  $('#ptitle').textContent = t('dragMap'); $('#pok').textContent = t(saving ? 'okSave' : s === 'from' ? 'okFrom' : 'okTo');
  map.invalidateSize({ animate: false }); drawMap();
  const cur = saving ? saved()[saving]?.point : pts[s], p = at || cur;
  // 已有名稱的點先沿用；地圖真的移動過才重新查地址
  pickPoint = !at && cur ? cur : null;
  const c = p || pts.from || gps || { lat: city().center[0], lon: city().center[1] };
  map.setView([c.lat, c.lon], p ? 18 : pts.from || gps ? 15 : 13, { animate: false });
  if (gps && s === 'from') circle = L.circle([gps.lat, gps.lon], { radius: gps.acc, color: '#0B63CE', weight: 1, fillOpacity: .12, interactive: false }).addTo(map);
  if (!pickPoint) moved(); else if (pickPoint === cur) showPick();
}
function showPick() {
  const p = pickPoint;
  $('#pname').textContent = p ? nameOf(p) : t('finding');
  $('#psub').textContent = !p ? '' : p.near ? t('near', { p: p.near }) : p.sub || '';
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
function closePick() { picking = null; pickPoint = null; pickSeq++; clearTimeout(pickTimer); circle?.remove(); circle = null; }
$('#pok').onclick = async () => {
  const s = picking, p = pickPoint; if (!s || !p) return;
  if (saving) { if (!p.name) await lookup(p); return savePlace({ label: nameOf(p), point: p }); }
  if (p !== pts[s]) setPoint(s, p, !p.name);
  settle.to = pts.to; settle();
};
$('#zin').onclick = () => map.setZoomAround(map.getCenter(), map.getZoom() + 1);
$('#zout').onclick = () => map.setZoomAround(map.getCenter(), map.getZoom() - 1);
$('#here').onclick = async () => { const g = await locate($('#here')); if (g && picking) map.setView([g.lat, g.lon], 18, { animate: false }); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#dlg').open && ['pick', 'search', 'settings', 'coupons'].includes(view)) back(); });

// ---------- 地點 ----------
const nameOf = p => !p ? '' : p.place ? p.place[langIdx()] : p.name || t(p.key || 'pinned');
function setPoint(s, p, reverse) {
  pts[s] = p = p && round6(p); route = null; actual = {}; chosen = null; msg(null);
  drawMap(); updateRoute();
  if (p && reverse) lookup(p).then(() => { if (pts[s] === p) render(); });
}
const here = g => setPoint('from', { lat: g.lat, lon: g.lon, key: 'myPos', acc: g.acc }, true);
const saved = () => store.get('places', {});
function savePlace({ label, sub, point }) {
  const k = saving, all = saved();
  all[k] = { label, sub, point: { lat: point.lat, lon: point.lon, name: point.place ? undefined : point.name, app: point.app, place: point.place } };
  store.set('places', all); saving = null; back(); toast(t('savedAs', { p: t(k) }));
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
// 同時間只定位一次，後來的人等同一個結果
let locating = null;
function locate(btn) {
  btn?.classList.add('wait');
  locating ||= position().finally(() => { locating = null; });
  return locating.finally(() => btn?.classList.remove('wait'));
}
function position() {
  if (!navigator.geolocation) { toast(t('geoFail')); return Promise.resolve(null); }
  return new Promise(done => {
    let best = null, id = null, timer = null, over = false;
    const end = err => {
      if (over) return; over = true;
      if (id != null) navigator.geolocation.clearWatch(id);
      clearTimeout(timer);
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

// ---------- 搜尋畫面 ----------
const city = () => (pts.from && cityAt(pts.from)) || (pts.to && cityAt(pts.to)) || (gps && cityAt(gps)) ||
  CITIES.find(c => c.tz === Intl.DateTimeFormat().resolvedOptions().timeZone) || CITIES[0];
let timer;
function openSearch(s, save = null) {
  saving = save; side = s;
  $('#stitle').textContent = save ? t('setPlace', { p: t(save) }) : t(s);
  $('#fields').className = 'fields' + (save ? ' single' : '');
  for (const k of ['from', 'to']) $('#' + k).value = save ? '' : nameOf(k === 'to' && pendingTo ? pendingTo : pts[k]);
  go('search');
  // iPhone 只有在點擊當下聚焦才會跳出鍵盤
  $('#' + s).focus({ preventScroll: true });
  if ($('#list').hidden) starters();
}
function closeSearch() { closeList(); document.activeElement?.blur?.(); $('#list').hidden = true; }
function closeList() { opts = []; active = -1; clearTimeout(timer); searchSeq++; for (const s of ['from', 'to']) { $('#' + s).setAttribute('aria-expanded', 'false'); $('#' + s).removeAttribute('aria-activedescendant'); } }
const row = (ic, text, sub, end) => [icon(ic), el('span', {}, text, sub ? el('small', { textContent: sub }) : null), end ? el('em', { textContent: end }) : null].filter(Boolean);
const away = (p, s = side) => { const ref = s === 'to' ? pts.from || gps : gps; return p && ref ? dist(metres(ref, p)) : ''; };
function showList(items, note, head) {
  opts = items; active = -1;
  const ul = $('#list'), s = side; ul.replaceChildren();
  const act = (ic, text, fn) => { const li = el('li', { className: 'do', onclick: fn, tabIndex: 0 }, ...row(ic, text)); li.setAttribute('role', 'button'); li.onkeydown = e => { if (e.key === 'Enter') fn(); }; return li; };
  // 還沒打字時才顯示捷徑，搜尋時把空間留給結果
  if (!$('#' + s).value.trim() || head) {
    if (s === 'from' || saving) ul.append(act('locate', t('locate'), useHere));
    ul.append(act('map', t('pickMap'), () => openPick(s)));
  }
  if (head) ul.append(el('li', { className: 'head', textContent: head }));
  items.forEach((o, i) => {
    const li = el('li', { id: 'o' + i }, ...row(o.ic || (o.recent ? 'clock' : 'pin'), o.label, o.sub, away(o.point))); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
    li.onmousedown = e => e.preventDefault(); li.onclick = () => choose(o); ul.append(li);
  });
  if (note) ul.append(el('li', { className: 'note', textContent: note }));
  if (note && !items.length && note === t('noResult')) ul.append(act('map', t('pickMap'), () => openPick(s)));
  ul.hidden = false; $('#' + side).setAttribute('aria-expanded', 'true');
}
async function useHere() {
  const s = side, g = await locate($('#list li.do')); if (!g || view !== 'search') return;
  const p = { lat: g.lat, lon: g.lon, key: 'myPos', acc: g.acc };
  if (g.acc > 50) { openPick(s, p); return toast(t('weakGps', { m: g.acc })); }
  if (saving) { await lookup(p); return savePlace({ label: nameOf(p), point: p }); }
  put(s, p, true);
}
function put(s, p, reverse) {
  if (s === 'from' && pendingTo) { pts.to = round6(pendingTo); pendingTo = null; }
  setPoint(s, p, reverse); settle.to = pts.to; settle();
}
function choose(o) {
  if (o.run) return o.run();
  if (saving) return savePlace(o);
  if (!o.point.place && !o.ic) remember(o);
  put(side, o.point);
}
const dist = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km';
// 最近選過的地點只存在這支手機
function recent() { try { return JSON.parse(localStorage.getItem('recent') || '[]').filter(o => Number.isFinite(o.point?.lat) && Number.isFinite(o.point?.lon) && typeof o.label === 'string'); } catch { return []; } }
function remember({ label, sub, point }) {
  try { localStorage.setItem('recent', JSON.stringify([{ label, sub, point: { lat: point.lat, lon: point.lon, name: point.name, app: point.app }, recent: true }, ...recent().filter(o => o.label !== label || o.sub !== sub)].slice(0, 5))); } catch {}
}
const local = q => {
  const cs = q ? CITIES : [city()], n = q.toLowerCase();
  return cs.flatMap(c => c.places).filter(p => !q || p.slice(0, 4).some(x => x.toLowerCase().includes(n)))
    .map(p => ({ label: p[langIdx()], point: { lat: p[4], lon: p[5], place: p } }));
};
const mine = () => ['homeP', 'work'].filter(k => saved()[k]).map(k => ({ ...saved()[k], label: t(k), sub: nameOf(saved()[k].point), ic: k }));
const starters = () => showList([...(saving ? [] : mine()), ...recent(), ...local('')], '', t(recent().length ? 'recentPop' : 'popular'));
// 離線索引在背景執行緒搜尋；第一次點搜尋欄時才下載
let worker, jobs = new Map(), jobId = 0;
function ask(q) {
  const c = city(), ref = pts.from || gps || { lat: c.center[0], lon: c.center[1] };
  if (!worker) {
    try { worker = new Worker('worker.js?v=9', { type: 'module' }); } catch { return Promise.resolve({ list: [], en: '' }); }
    worker.onmessage = e => { jobs.get(e.data.id)?.(e.data); jobs.delete(e.data.id); };
    worker.onerror = () => { for (const f of jobs.values()) f({ list: [], en: '' }); jobs.clear(); };
  }
  return new Promise(done => {
    const id = ++jobId; jobs.set(id, done);
    worker.postMessage({ id, city: c.id, q, near: { lat: ref.lat, lon: ref.lon }, extra: c.places.map(p => [p.slice(0, 4).join('|'), p[4] * 1e5, p[5] * 1e5, 9]) });
  });
}
function fromIndex(r) {
  const d = display(r.names, lang), c = city(), place = r.kind === 9 && c.places.find(p => Math.abs(p[4] - r.lat) < 1e-6 && Math.abs(p[5] - r.lon) < 1e-6);
  return { label: d.label, sub: d.other, point: place ? { lat: r.lat, lon: r.lon, place } : { lat: r.lat, lon: r.lon, name: d.label, app: c.id === 'bkk' ? d.latin : r.names[0] } };
}
async function online(q) {
  const ref = pts.from || gps, [lat, lon] = ref ? [ref.lat, ref.lon] : city().center;
  // 只找城市周邊約 150 公里，避免跳出外國同名地點
  const { box: [s, w, n, e] } = city(), bbox = [w - 1, s - 1.2, e + 1, n + 1.2].map(x => x.toFixed(2)).join(',');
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
    const { box: [s, w, n, e] } = city();
    const d = await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=7&accept-language=${lang}&viewbox=${w},${n},${e},${s}&q=${encodeURIComponent(q)}`);
    if (seq !== searchSeq) return;
    const found = d.map(x => { const [name, ...rest] = x.display_name.split(', '); return { label: x.name || name, sub: rest.join(', '), point: { lat: +x.lat, lon: +x.lon, name: x.name || name } }; });
    showList(found, found.length ? '' : t('noResult'));
  } catch { if (seq === searchSeq) showList([], t('searchFail')); }
}
for (const s of ['from', 'to']) {
  const inp = $('#' + s);
  inp.onfocus = () => {
    ask(''); if (view !== 'search') return;
    if (side !== s || $('#list').hidden) { side = s; if (!saving) $('#stitle').textContent = t(s); starters(); }
    setTimeout(() => inp.select(), 0);
  };
  inp.oninput = () => {
    clearTimeout(timer); searchSeq++; const q = inp.value.trim();
    if (!q) return starters();
    if ($('#list li.head')) showList(local(q).slice(0, 4), t('searching'));
    if (q.length > 1) timer = setTimeout(() => search(q), 300); else showList(local(q));
  };
  inp.onkeydown = e => {
    if (e.isComposing || e.keyCode === 229) return;   // 中文、日文輸入法選字中
    if (e.key === 'Enter') { e.preventDefault(); const o = opts[active]; if (o) choose(o); else inp.blur(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !opts.length) return;
    e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
    document.querySelectorAll('#list [role=option]').forEach((li, i) => { li.setAttribute('aria-selected', i === active); if (i === active) li.scrollIntoView({ block: 'nearest' }); });
    inp.setAttribute('aria-activedescendant', 'o' + active);
  };
}
$('#form').onsubmit = e => e.preventDefault();
document.querySelectorAll('.field').forEach(f => f.addEventListener('click', e => { if (e.target.tagName !== 'INPUT') $('#' + f.dataset.side).focus(); }));
// 開始捲動清單就收起鍵盤，和 iPhone 內建 App 一樣
$('#search').addEventListener('touchmove', () => { if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur(); }, { passive: true });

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
  busy = false; route = r;
  msg(!r ? 'noRoute' : r.rough ? 'roughTrip' : null);
  drawMap(); render();
}

// ---------- 首頁 ----------
function renderHome() {
  $('#hfrom b').textContent = pts.from ? nameOf(pts.from) : t('setFrom');
  const tiles = ['homeP', 'work'].map(k => { const o = saved()[k]; return el('button', { type: 'button', onclick: () => o ? start(o.point) : openSearch('to', k) }, icon(k), el('span', { textContent: t(k) }), o ? null : el('small', { textContent: t('add') })); });
  const c = city(), air = c.places.filter((p, i) => /airport/i.test(p[1])).slice(0, 2);
  tiles.push(...air.map(p => el('button', { type: 'button', onclick: () => start({ lat: p[4], lon: p[5], place: p }) }, icon('plane'), el('span', { textContent: p[1].match(/\((\w+)\)/)?.[1] || p[langIdx()] }), el('small', { textContent: t('airport') }))));
  $('#tiles').replaceChildren(...tiles);
  const list = [...recent(), ...local('').filter(o => !air.includes(o.point.place))].slice(0, 9);
  $('#hhead').textContent = t(recent().length ? 'recentPop' : 'popular');
  $('#places').replaceChildren(...list.map(o => el('li', {}, el('button', { type: 'button', onclick: () => start(o.point) }, ...row(o.recent ? 'clock' : 'pin', o.label, o.sub, away(o.point, 'to'))))));
  $('#promo').hidden = standalone || !!store.get('noPromo', false);
}
// 從首頁直接選目的地：有上車點就看價格，沒有就先定位
function start(p) {
  settle.to = round6(p);
  if (!pts.from) return askFrom();
  setPoint('to', p); go('result');
}
$('#where').onclick = () => openSearch('to');
$('#hfrom').onclick = () => openSearch('from');
$('#promo button').onclick = () => install();
$('#promo .x').onclick = () => { store.set('noPromo', true); $('#promo').hidden = true; };

// ---------- 比價 ----------
function msg(key) { msgKey = key; $('#msg').hidden = !key; $('#msg').textContent = key ? t(key) : ''; }
function toast(s, ms = 3500) { const n = $('#toast'); n.textContent = s; n.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(hideToast, ms); }
function hideToast() { clearTimeout(toast.h); $('#toast').hidden = true; }

// 給叫車 App 的名稱：常用地點用當地 App 找得到的寫法，沒有地址就給座標，不傳「我的位置」
const appName = p => p.place ? p.place[p.lat > 20 ? 0 : 1] : p.app || p.name || `${p.lat}, ${p.lon}`;
const fresh = () => gps && Date.now() - gps.at < 3e5;
const gap = () => fresh() ? metres(gps, pts.from) : null;

// 用真正的連結而不是程式跳轉，手機瀏覽器才會穩定地開啟 App
function openLink(id) {
  const p = PLATFORMS[id], a = { ...pts.from, name: appName(pts.from) }, b = { ...pts.to, name: appName(pts.to) };
  const n = el('a', { className: 'go', href: appUrl(p, a, b, os) }, t('open', { p: p.name }), icon('out'));
  if (p.link || os === 'desktop') { n.target = '_blank'; n.rel = 'noopener'; }
  // Bolt 只收目的地：上車點不同時，改複製上車點讓使用者貼上
  const g = gap(), far = p.fills === 'to' && (g == null || g > 100);
  n.onclick = () => { opened = id; if (!p.link) navigator.clipboard?.writeText(far ? a.name : b.name).then(() => toast(t(far ? 'copiedFrom' : 'copied'))).catch(() => {}); };
  return n;
}
function openHint(id) {
  const p = PLATFORMS[id], g = gap();
  if (!p.link && os === 'desktop') return el('p', { className: 'hint', textContent: t('phoneOnly') });
  const far = p.fills === 'to' && g != null && g > 100;
  return el('p', { className: 'hint' + (far ? ' warn' : ''), textContent: t(p.fills === 'both' ? 'fillBoth' : far ? 'fillFar' : 'fillTo', { p: p.name, x: g == null ? '' : dist(g) }) });
}
// 從叫車 App 回來時，直接問看到的價格
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !opened || !route || view !== 'result') return;
  const id = opened; opened = null; askPrice(id, true);
});

const levels = ['auto', 'quiet', 'normal', 'peak'];
function render() {
  renderHome();
  $('#tfrom').textContent = nameOf(pts.from) || t('from'); $('#tto').textContent = nameOf(pts.to) || t('to');
  const box = $('#rides');
  if (!route) {
    if (busy) box.replaceChildren(el('h2', { textContent: t('calc') }), ...[1, 2].map(() => el('div', { className: 'load' })));
    else box.replaceChildren(...(msgKey ? [el('button', { type: 'button', className: 'go', textContent: t('changePlace'), onclick: () => openSearch(msgKey === 'unsupported' ? 'from' : 'to') })] : []));
    return;
  }
  const c = cityAt(pts.from), level = traffic === 'auto' ? autoTraffic(localTime(c.tz)) : traffic;
  const q = quote(c, route.km, route.min, level), mine = usable(coupons(), c.id, localTime(c.tz).date), r = rank(q.rides, actual, mine), best = r.list[0], next = r.list[1];
  const money = n => c.symbol + Math.round(n).toLocaleString('en-US');
  const mixed = !r.allActual && r.list.some(x => x.actual != null), sel = r.list.find(x => x.id === chosen) || best;
  render.now = { q, r, c, money, sel };

  const rides = r.list.map(x => {
    const p = PLATFORMS[x.id];
    const n = el('button', { type: 'button', className: 'ride' + (x === sel ? ' on' : ''), onclick: () => { chosen = x.id; render(); } },
      el('span', { className: 'logo', textContent: p.name[0] }),
      el('span', {}, el('b', {}, p.name, x === best && next && r.gap ? el('i', { textContent: t(r.allActual ? 'cheapestReal' : mixed ? 'cheapestMix' : 'cheapestEst') }) : null),
        x.off && !(x === best && next) ? null : el('small', { textContent: x === best && next ? (r.gap ? t(r.allActual ? 'saveReal' : 'save', { p: PLATFORMS[next.id].name, x: money(r.gap) }) : t('same')) : x.service }),
        x.off ? el('small', { className: 'cut', textContent: t('couponCut', { x: money(x.off) }) }) : null),
      el('span', { className: 'price' }, (x.actual == null ? '~' : '') + money(x.price), el('small', {}, x.off ? el('s', { textContent: money(x.mid) }) : null, x.off ? ' ' : null, t(x.actual != null ? 'realTag' : 'est'))));
    n.dataset.id = x.id; n.setAttribute('aria-pressed', x === sel); n.style.setProperty('--c', p.color); return n;
  });
  const off = route.snap && [['from', route.snap[0]], ['to', route.snap[1]]].find(([s, d]) => d > 80 && !pts[s].place);
  const tap = (ic, text, value, fn) => el('li', {}, el('button', { type: 'button', onclick: fn }, icon(ic), el('span', { textContent: text }), value ? el('em', { textContent: value }) : null, icon('next')));
  const p = PLATFORMS[sel.id];
  box.replaceChildren(
    el('h2', {}, t('choose'), el('small', { textContent: t('trip', { km: route.km.toFixed(1), min: q.min }) })), ...rides,
    openLink(sel.id), sel.off ? el('p', { className: 'hint cut', textContent: t('couponUse', { p: p.name, c: couponName(sel.coupon) }) }) : '', openHint(sel.id),
    r.close && el('p', { className: 'hint', textContent: t('close') }) || '',
    pts.from.acc > 50 ? el('button', { type: 'button', className: 'hint warn', textContent: t('weakTap', { m: pts.from.acc }), onclick: () => openPick('from') }) : '',
    off ? el('button', { type: 'button', className: 'hint warn', textContent: t('offRoad', { p: t(off[0]), x: dist(off[1]) }), onclick: () => openPick(off[0]) }) : '',
    el('ul', { className: 'rows' },
      tap('tag', t('coupons'), mine.length ? t('couponN', { n: mine.length }) : t('add'), () => go('coupons')),
      tap('edit', t('realRow', { p: p.name }), sel.actual != null ? money(sel.actual) : '', () => askPrice(sel.id)),
      tap('car', t('traffic'), t(traffic) + (traffic === 'auto' ? `・${t(level)}` : ''), pickTraffic),
      tap('pin', t('tuneFrom'), '', () => openPick('from')), tap('pin', t('tuneTo'), '', () => openPick('to'))),
    el('ul', { className: 'rows' },
      tap('meter', t('taxiRef'), '~' + money(q.taxi.mid), explain), tap('info', t('how'), '', explain),
      !p.link && os !== 'desktop' ? el('li', {}, el('a', { href: storeUrl(p, os), target: '_blank', rel: 'noopener' }, icon('get'), el('span', { textContent: t('store', { p: p.name }) }), icon('next'))) : null));
}
$('#tripfrom').onclick = () => openSearch('from');
$('#tripto').onclick = () => openSearch('to');
$('#swap').onclick = () => { [pts.from, pts.to] = [pts.to, pts.from]; route = null; actual = {}; chosen = null; msg(null); drawMap(); updateRoute(); };

// ---------- 小視窗 ----------
function modal(title, ...kids) {
  const d = $('#dlg'); d.replaceChildren(el('h2', { textContent: title, tabIndex: -1, autofocus: true }), ...kids);
  if (!d.open) d.showModal(); return d;
}
const closeDlg = () => $('#dlg').close();
const doneBtn = (text = t('ok')) => el('button', { type: 'button', className: 'soft', textContent: text, onclick: closeDlg });
$('#dlg').onclick = e => { if (e.target === $('#dlg')) closeDlg(); };

function askPrice(id, returned) {
  const p = PLATFORMS[id], { c } = render.now, inp = el('input', { id: 'actual', type: 'text', inputMode: 'decimal', placeholder: '0', value: actual[id] || '', enterKeyHint: 'done', autocomplete: 'off' });
  inp.setAttribute('aria-label', t('enter', { p: p.name }));
  const f = el('form', {}, el('label', { className: 'big' }, el('span', { textContent: c.symbol }), inp), el('p', { textContent: t('enterHelp') }), el('button', { className: 'go', textContent: t('update') }));
  f.onsubmit = e => { e.preventDefault(); const v = parseFloat(inp.value.replace(/[^\d.]/g, '')); actual[id] = v > 0 ? v : 0; chosen = null; closeDlg(); render(); };
  modal(t(returned ? 'sawPrice' : 'enter', { p: p.name }), f, doneBtn(t('later')));
  if (!returned) inp.focus();
}
function pickTraffic() {
  modal(t('traffic'), el('ul', { className: 'rows check' }, ...levels.map(k => { const b = el('button', { type: 'button', onclick: () => { traffic = k; closeDlg(); render(); } }, el('span', { textContent: t(k) }), traffic === k ? icon('check') : null); b.setAttribute('aria-pressed', traffic === k); return el('li', {}, b); })));
}
function explain() {
  const { q, r, c, money } = render.now, sep = lang === 'zh-Hant' || lang === 'ja' ? '' : ' ';
  const line = (n, a, b, note) => el('p', {}, el('b', { textContent: `${n}  ${money(a)}–${money(b)}` }), note ? el('br') : null, note || null);
  const src = el('p', { className: 'src' }, t('source') + ' ');
  [...q.rides.map(x => [PLATFORMS[x.id].name, x.source]), ['Taxi', q.taxi.source]].forEach(([n, href], i) => src.append(i ? ' · ' : '', el('a', { href, target: '_blank', rel: 'noopener', textContent: n })));
  modal(t('how'), ...r.list.map(x => line(PLATFORMS[x.id].name, x.low, x.high, t(x.confidence) + (x.note ? sep + (sep ? '· ' : '。') + t(x.note) : ''))),
    line(t('taxiRef'), q.taxi.low, q.taxi.high, q.taxi.mid < r.list[0].price ? t('taxiCheaper') : ''),
    el('p', { textContent: [t('disclaimer'), c.tolls && t('tolls'), q.extra && t('extra', { x: money(q.extra) }), ...q.unavailable.map(u => t(u.reason) + (sep ? '.' : '。'))].filter(Boolean).join(sep) }), src, doneBtn());
}

// ---------- 優惠券：只存在這支手機 ----------
const coupons = () => store.get('coupons', []).filter(c => CITIES.some(x => x.id === c.city && x.fares[c.app]) && c.value > 0);
const cash = (c, n) => CITIES.find(x => x.id === c.city).symbol + n;
const couponName = c => c.kind === 'p' ? t(c.max ? 'offPctMax' : 'offPct', { v: c.value, m: cash(c, c.max) }) : t('offCash', { m: cash(c, c.value) });
const couponSub = c => [c.rides && t('ridesLeft', { n: c.rides }), c.until && t('untilDay', { d: c.until.slice(5).replace('-', '/') })].filter(Boolean).join(' · ');
const couponRow = c => [el('span', { className: 'logo', textContent: PLATFORMS[c.app].name[0], style: `--c:${PLATFORMS[c.app].color}` }), el('span', {}, el('b', { textContent: `${PLATFORMS[c.app].name}  ${couponName(c)}` }), el('small', { textContent: couponSub(c) }))];
function renderCoupons() {
  const all = coupons(), save = list => { store.set('coupons', list); renderCoupons(); };
  const live = c => usable([c], c.city, localTime(CITIES.find(x => x.id === c.city).tz).date).length > 0;
  $('#cpbody').replaceChildren(
    el('p', { className: 'src', textContent: t(all.length ? 'couponHelp' : 'couponNone') }),
    ...(all.length ? [el('ul', { className: 'rows' }, ...all.map((c, i) => el('li', { className: 'cp' + (live(c) ? '' : ' off') }, ...couponRow(c),
      live(c) && c.rides ? el('button', { type: 'button', className: 'del', textContent: t('usedOne'), onclick: () => save(all.map((x, j) => j === i ? { ...x, rides: x.rides - 1 } : x).filter(x => x.rides !== 0)) }) : live(c) ? null : el('em', { textContent: t('expired') }),
      el('button', { type: 'button', className: 'del', textContent: t('remove'), onclick: () => save(all.filter((_, j) => j !== i)) }))))] : []),
    el('button', { type: 'button', className: 'go', textContent: t('couponAdd'), onclick: addCoupon }));
}
function addCoupon() {
  const c = city(), sel = (id, items) => el('select', { id }, ...items.map(([value, textContent]) => el('option', { value, textContent })));
  const num = (id, ph) => el('input', { id, type: 'text', inputMode: 'numeric', placeholder: ph, autocomplete: 'off' });
  const line = (k, n) => el('label', { className: 'line' }, el('span', { textContent: t(k) }), n);
  const kind = sel('ckind', [['p', '%'], ['a', c.symbol]]), max = line('cpMax', num('cmax', t('optional')));
  kind.onchange = () => { max.hidden = kind.value === 'a'; };
  const f = el('form', {}, line('cpApp', sel('capp', Object.keys(c.fares).filter(k => !c.fares[k].unavailable).map(k => [k, PLATFORMS[k].name]))),
    line('cpKind', kind), line('cpValue', num('cval', '20')), max, line('cpRides', num('crides', t('optional'))),
    line('cpUntil', el('input', { id: 'cuntil', type: 'date' })), el('button', { className: 'go', textContent: t('couponAdd') }));
  const int = id => +$(id).value.replace(/\D/g, '') || 0;
  f.onsubmit = e => {
    e.preventDefault();
    const [n] = parseCoupons([c.id, $('#capp').value, kind.value + int('#cval'), kind.value === 'p' ? int('#cmax') : 0, int('#crides'), $('#cuntil').value || 0].join('.'));
    if (!n) return $('#cval').focus();
    store.set('coupons', [...coupons(), n]); closeDlg(); renderCoupons();
  };
  modal(t('couponAdd'), f, doneBtn(t('cancel')));
}
// 從連結加入優惠券：內容放在 # 後面，不會傳到伺服器；先給使用者看過再存
function importCoupons() {
  const m = /^#coupons=(.+)/.exec(location.hash); if (!m) return;
  history.replaceState({ v: view }, '', location.pathname + location.search);
  const list = parseCoupons(m[1]); if (!list.length) return;
  modal(t('couponImport', { n: list.length }), el('ul', { className: 'rows' }, ...list.map(c => el('li', { className: 'cp' }, ...couponRow(c)))),
    el('button', { type: 'button', className: 'go', textContent: t('couponSave'), onclick: () => {
      const key = c => JSON.stringify([c.city, c.app, c.kind, c.value, c.max]), keys = list.map(key);
      store.set('coupons', [...coupons().filter(c => !keys.includes(key(c))), ...list]); closeDlg(); go('coupons');
    } }), doneBtn(t('cancel')));
}
addEventListener('hashchange', importCoupons);

// ---------- 設定與安裝 ----------
function renderSettings() {
  const group = (head, ...items) => [el('h3', { textContent: head }), el('ul', { className: 'rows' }, ...items)];
  const place = k => { const o = saved()[k]; return el('li', {}, el('button', { type: 'button', onclick: () => openSearch('to', k) }, icon(k), el('span', {}, t(k), el('small', { textContent: o ? nameOf(o.point) : t('notSet') })), icon('next')),
    o ? el('button', { type: 'button', className: 'del', textContent: t('remove'), onclick: () => { const a = saved(); delete a[k]; store.set('places', a); renderSettings(); } }) : null); };
  $('#setbody').replaceChildren(
    ...group(t('lang'), ...Object.entries(LANGS).map(([k, v]) => { const b = el('button', { type: 'button', onclick: () => { lang = k; store.lang(k); applyLang(); renderSettings(); } }, el('span', { textContent: v, lang: k }), k === lang ? icon('check') : null); b.setAttribute('aria-pressed', k === lang); return el('li', {}, b); })),
    ...group(t('myPlaces'), place('homeP'), place('work'), recent().length ? el('li', {}, el('button', { type: 'button', onclick: () => { store.set('recent', []); renderSettings(); toast(t('cleared')); } }, icon('clock'), el('span', { textContent: t('clearRecent') }))) : null),
    el('ul', { className: 'rows' }, el('li', {}, el('button', { type: 'button', onclick: () => go('coupons') }, icon('tag'), el('span', { textContent: t('coupons') }), icon('next')))),
    ...(standalone ? [] : group('', el('li', {}, el('button', { type: 'button', onclick: install }, icon('get'), el('span', { textContent: t('install') }), icon('next')))).slice(1)),
    el('p', { className: 'src' }, t('disclaimer'), el('br'), '© OpenStreetMap contributors · Overture Maps Foundation'));
}
store.lang = k => { try { localStorage.setItem('lang', k); } catch {} };   // 語言存純文字，和 i18n.js 的讀法一致
$('#menu').onclick = () => go('settings');
function install() {
  if (installEvt) { installEvt.prompt(); installEvt = null; return; }
  const steps = os === 'ios' ? [['share', 'ios1'], ['addbox', 'ios2'], ['check', 'ios3']] : [['menu', 'and1'], ['get', 'and2']];
  modal(t('install'), el('ol', { className: 'steps' }, ...steps.map(([ic, k]) => el('li', {}, icon(ic), el('span', { textContent: t(k) })))), os === 'ios' ? el('p', { textContent: t('iosAlt') }) : '', doneBtn());
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { store.set('noPromo', true); $('#promo').hidden = true; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

function applyLang() {
  document.documentElement.lang = lang; document.title = t('title');
  document.querySelectorAll('[data-t]').forEach(n => n.textContent = t(n.dataset.t));
  document.querySelectorAll('[data-ph]').forEach(n => n.placeholder = t(n.dataset.ph));
  document.querySelectorAll('[data-label]').forEach(n => n.setAttribute('aria-label', t(n.dataset.label)));
  msg(msgKey); render();
}
history.replaceState({ v: 'home' }, '');
applyLang(); apply('home'); importCoupons();
// 之前已允許定位就直接帶入上車點；沒允許過則等使用者選目的地時再問
navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted' && !pts.from) return locate().then(g => { if (g && !pts.from && view === 'home') here(g); }); }).catch(() => {});
