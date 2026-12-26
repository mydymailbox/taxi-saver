// 車資計算（純函式，不碰畫面，方便測試）
import { CITIES } from './cities.js?v=7';

// App 叫車的動態加價（推估）：[低, 中, 高]
export const SURGE = { quiet: [1, 1, 1.15], normal: [1, 1, 1.3], peak: [1.2, 1.5, 2.2] };

export const cityAt = p => CITIES.find(({ box: [s, w, n, e] }) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e) || null;

export function localTime(tz, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', weekday: 'short',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(now).map(x => [x.type, x.value]));
  return { hour: +p.hour + p.minute / 60, date: `${p.year}-${p.month}-${p.day}`, weekend: ['Sat', 'Sun'].includes(p.weekday) };
}

export function autoTraffic({ hour, weekend }) {
  if (hour >= 22 || hour < 6) return 'quiet';
  if (!weekend && ((hour >= 7 && hour < 9.5) || (hour >= 16.5 && hour < 20))) return 'peak';
  return 'normal';
}

export function distanceFare({ base, baseKm, tiers }, km) {
  let total = base, from = baseKm;
  for (const [to, price] of tiers) {
    if (km <= from) break;
    total += (Math.min(km, to) - from) * price;
    from = to;
  }
  return total;
}

function rideBase(rule, km, min, traffic) {
  if (rule.type === 'tiers') return distanceFare(rule, km);
  const perMin = traffic === 'peak' && rule.perMinPeak || rule.perMin;
  return Math.max(rule.min, rule.base + km * rule.perKm + min * perMin);
}

// freeMin：路線服務給的順暢行車時間
export function quote(city, km, freeMin, traffic, now = new Date()) {
  const t = localTime(city.tz, now);
  const min = freeMin * city.traffic[traffic];
  const extra = city.surcharge ? city.surcharge(t) : 0;
  const rides = [], unavailable = [];
  for (const [id, f] of Object.entries(city.fares)) {
    if (f.unavailable) { unavailable.push({ id, reason: f.unavailable }); continue; }
    const base = rideBase(f.rule, km, min, traffic) * (f.scale || 1);
    const [low, mid, high] = (city.surge?.[traffic] || SURGE[traffic]).map(m => Math.round(base * m + extra));
    rides.push({ id, service: f.service, confidence: f.confidence, source: f.source, note: f.note, low, mid, high });
  }
  let meter = city.taxi;
  for (const [day, change] of Object.entries(meter.from || {})) if (t.date >= day) meter = { ...meter, ...change };
  const dist = distanceFare(meter, km) + extra, slow = (min - freeMin) * meter.perSlowMin;
  const taxi = { low: Math.round(dist + slow * 0.5), mid: Math.round(dist + slow), high: Math.round(dist + slow * 1.5), source: meter.source };
  return { min: Math.round(min), rides, unavailable, taxi, extra };
}

// actual：使用者填入的 App 實際報價 { uber: 120 }；有填就以實際價為準
export function rank(rides, actual = {}) {
  const list = rides.map(r => ({ ...r, actual: actual[r.id] > 0 ? actual[r.id] : null }))
    .map(r => ({ ...r, price: r.actual ?? r.mid })).sort((a, b) => a.price - b.price);
  const allActual = list.length > 0 && list.every(r => r.actual != null);
  const gap = list.length > 1 ? list[1].price - list[0].price : 0;
  return { list, allActual, gap, close: list.length > 1 && !allActual && gap / list[1].price < 0.1 };
}

export function haversineKm(a, b) {
  const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
