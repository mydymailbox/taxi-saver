import { build } from './search.js?v=6';
const cache = {};
const load = async f => { const r = await fetch(`data/${f}.json?v=6`); if (!r.ok) throw new Error(f); return r.json(); };
const index = (city, extra) => cache[city] ||= Promise.all([load(city), load('terms')]).then(([rows, terms]) => build([...extra, ...rows], terms));
onmessage = async ({ data: { id, city, extra, q, near } }) => {
  try { const x = await index(city, extra); postMessage({ id, list: q ? x.find(q, near) : [], en: q ? x.english(q) : '' }); }
  catch { delete cache[city]; postMessage({ id, list: [], en: '', failed: true }); }
};
