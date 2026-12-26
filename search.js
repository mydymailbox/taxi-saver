// 離線多語地名搜尋：把中、日、泰文名稱換成英文關鍵字，再和各語言名稱一起比對
const KANA = { ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o', カ: 'ka', キ: 'ki', ク: 'ku', ケ: 'ke', コ: 'ko', サ: 'sa', シ: 'shi', ス: 'su', セ: 'se', ソ: 'so', タ: 'ta', チ: 'chi', ツ: 'tsu', テ: 'te', ト: 'to', ナ: 'na', ニ: 'ni', ヌ: 'nu', ネ: 'ne', ノ: 'no', ハ: 'ha', ヒ: 'hi', フ: 'fu', ヘ: 'he', ホ: 'ho', マ: 'ma', ミ: 'mi', ム: 'mu', メ: 'me', モ: 'mo', ヤ: 'ya', ユ: 'yu', ヨ: 'yo', ラ: 'ra', リ: 'ri', ル: 'ru', レ: 're', ロ: 'ro', ワ: 'wa', ヲ: 'o', ン: 'n', ガ: 'ga', ギ: 'gi', グ: 'gu', ゲ: 'ge', ゴ: 'go', ザ: 'za', ジ: 'ji', ズ: 'zu', ゼ: 'ze', ゾ: 'zo', ダ: 'da', ヂ: 'ji', ヅ: 'zu', デ: 'de', ド: 'do', バ: 'ba', ビ: 'bi', ブ: 'bu', ベ: 'be', ボ: 'bo', パ: 'pa', ピ: 'pi', プ: 'pu', ペ: 'pe', ポ: 'po', ヴ: 'v', ァ: 'a', ィ: 'i', ゥ: 'u', ェ: 'e', ォ: 'o', ャ: 'a', ュ: 'u', ョ: 'o' };
const THAI = { k: 'กขฃคฅฆ', n: 'งนณ', c: 'จฉชฌ', s: 'ซสศษ', t: 'ดฎตฏถทธฐฑฒ', p: 'บปผพภฝฟ', m: 'ม', r: 'รลฬฤ' };
const THAI_MAP = Object.fromEntries(Object.entries(THAI).flatMap(([k, v]) => [...v].map(c => [c, k])));
const same = s => s.replace(/(.)\1+/g, '$1');

// 發音骨架：只留子音，讓「ラマダ」「รามาดา」「Ramada」變成同一串
export function skeleton(s) {
  if (/[\u0e00-\u0e7f]/.test(s)) return same([...s.replace(/[ก-ฮ][ิุ]?์/g, '')].map(c => THAI_MAP[c] || '').join(''));
  s = s.replace(/[ァ-ヴ]/g, c => KANA[c] || '').toLowerCase();
  return same(s.replace(/ph/g, 'p').replace(/sh|ts/g, 's').replace(/ch|j/g, 'c').replace(/c(?=[eiy])/g, 's').replace(/ng/g, 'n').replace(/x/g, 'ks')
    .replace(/[gq]/g, 'k').replace(/c(?=[aourltk]|$)/g, m => m).replace(/[bfv]/g, 'p').replace(/d/g, 't').replace(/l/g, 'r').replace(/z/g, 's').replace(/[aeiouhwy']/g, '').replace(/[^kncstpmr]/g, ''));
}

export function makeNormalizer({ from, to }) {
  const map = new Map([...from].map((c, i) => [c, [...to][i]]));
  const toArr = [...to]; [...from].forEach((c, i) => map.set(c, toArr[i]));
  return s => [...s.normalize('NFKC').toLowerCase()].map(c => map.get(c) || (c >= 'ぁ' && c <= 'ゖ' ? String.fromCharCode(c.charCodeAt(0) + 96) : c)).join('')
    .replace(/[\u00c0-\u024f\u1e00-\u1eff]/g, c => c.normalize('NFD')[0]).replace(/[‘’'`´]/g, '').replace(/[·・･]/g, ' ').replace(/[=＝\-–—_,.，。()（）\[\]「」/|&@#!:;"“”]+/g, ' ');
}
const words = s => s.match(/[a-z]+|\d+/g) || [];
const KIND = { 1: ['hotel'], 2: ['mall', 'department', 'store'], 3: ['hospital'], 4: ['station'], 8: ['road', 'soi'] };
const WEAK = new Set(['bangkok', 'thailand', 'taipei', 'taiwan', 'hotel', 'the', 'by', 'at', 'of', 'and', 'road', 'station', 'city', 'mall', 'rd', 'international']);
const WEIGHT = { 1: .03, 2: .05, 3: .03, 4: .05, 5: .05, 6: .02, 7: 0, 8: .02, 9: .3 };

export function build(rows, data) {
  const norm = makeNormalizer(data), terms = new Map(Object.entries(data.terms).map(([k, v]) => [norm(k).replace(/\s+/g, ''), v]));
  const maxLen = Math.max(...[...terms.keys()].map(k => k.length));
  // 先切出字典裡最長的詞，剩下的保留原文
  function split(text) {
    const out = [];
    for (const part of text.match(/[a-z]+|\d+|[^\sa-z\d][^a-z\d]*/g) || []) {
      if (/^[a-z\d]/.test(part)) { out.push({ raw: part, alt: [[part]], latin: true }); continue; }
      let rest = '';
      const flush = () => { if (/[^ー่้๊๋ะัาิีึืุูเแโใไๆๅํ็์]/.test(rest)) out.push({ raw: rest, alt: [] }); rest = ''; };
      for (let i = 0; i < part.length;) {
        if (part[i] === ' ') { flush(); i++; continue; }
        // 名稱中間有沒有空格都算同一個詞
        let hit = null, end = i, key = '';
        for (let n = i; n < part.length && key.length < maxLen; n++) { if (part[n] === ' ') continue; key += part[n]; if (terms.has(key)) { hit = key; end = n + 1; } }
        if (hit) { flush(); out.push({ raw: hit, alt: terms.get(hit).map(words) }); i = end; } else rest += part[i++];
      }
      flush();
    }
    return out;
  }
  const post = new Map(), skel = new Map(), items = [];
  const add = (w, i) => { let p = post.get(w); if (!p) post.set(w, p = []); if (p[p.length - 1] !== i) p.push(i); };
  rows.forEach(([names, lat, lon, kind], i) => {
    const text = norm(names.replace(/\|/g, ' | ')), set = new Set(words(text));
    if (!/[a-z]{3}/.test(text)) for (const g of split(text)) if (g.alt.length) g.alt[0].forEach(w => set.add(w));
    const own = set.size;
    for (const w of set) add(w, i);
    for (const w of KIND[kind] || []) if (!set.has(w)) add(w, i);
    items.push({ names: names.split('|'), lat: lat / 1e5, lon: lon / 1e5, kind, raw: names.split('|').map(n => norm(n).replace(/\s+/g, '')).join('|'), own });
  });
  for (const w of post.keys()) if (/^[a-z]{3,}/.test(w)) { const s = skeleton(w); if (s.length > 1) (skel.get(s) || skel.set(s, []).get(s)).push(w); }
  const vocab = [...post.keys()].filter(w => /^[a-z]/.test(w)).sort(), N = rows.length;
  const idf = w => WEAK.has(w) ? .6 : Math.min(9, Math.log(1 + N / (post.get(w)?.length || 1)));

  function find(query, near, limit = 8) {
    const groups = split(norm(query).trim()); if (!groups.length) return [];
    const got = new Map(); let total = 0;
    groups.forEach((g, gi) => {
      const hits = new Map(), hit = (i, v) => { if (v > (hits.get(i) || 0)) hits.set(i, v); };
      let weight = 0;
      const byWords = (ws, v) => {
        const sum = ws.reduce((a, w) => a + idf(w), 0), acc = new Map();
        for (const w of ws) for (const i of post.get(w) || []) acc.set(i, (acc.get(i) || 0) + idf(w) / sum);
        for (const [i, x] of acc) if (x > .5) hit(i, v * x);
      };
      for (const ws of g.alt) { byWords(ws, 1); const x = ws.reduce((a, w) => a + idf(w), 0); weight = weight ? Math.min(weight, x) : x; }
      if (g.latin && /^[a-z]/.test(g.raw)) {
        if (gi === groups.length - 1 && g.raw.length > 1) { // 還沒打完的最後一個字
          let lo = 0, hi = vocab.length; while (lo < hi) { const m = lo + hi >> 1; vocab[m] < g.raw ? lo = m + 1 : hi = m; }
          for (let j = lo, n = 0; j < vocab.length && vocab[j].startsWith(g.raw) && n < 300; j++, n++) for (const i of post.get(vocab[j])) hit(i, .9);
        }
        if (g.raw.length > 5) items.forEach((it, i) => { if (it.raw.includes(g.raw)) hit(i, .9); }); // 連寫：nakniwat
      }
      const han = /[\u4e00-\u9fff]/.test(g.raw);
      if (!g.latin) items.forEach((it, i) => { if (it.raw.includes(g.raw)) hit(i, 1); });
      if (!g.alt.length || g.latin && !post.has(g.raw)) {
        weight = g.latin && /^\d/.test(g.raw) ? 4 : 6;
        if (han && g.raw.length > 2) {
          const bi = []; for (let j = 0; j < g.raw.length - 1; j++) bi.push(g.raw.slice(j, j + 2));
          items.forEach((it, i) => { let n = 0; for (const b of bi) if (it.raw.includes(b)) n++; if (n / bi.length >= .5) hit(i, .85 * n / bi.length); });
        } else if (!han && !/^\d/.test(g.raw)) {
          const s = skeleton(g.raw); if (s.length > 1) for (const w of skel.get(s) || []) for (const i of post.get(w)) hit(i, s.length > 2 ? .8 : .6);
        }
      }
      if (/^\d+$/.test(g.raw)) weight = Math.max(weight, 5);
      total += weight;
      for (const [i, v] of hits) { const e = got.get(i) || { s: 0, n: 0 }; e.s += v * weight; e.n++; got.set(i, e); }
    });
    const out = [];
    for (const [i, e] of got) {
      const cover = e.s / total; if (cover < .5) continue;
      const it = items[i], far = near ? Math.min(1, Math.hypot(it.lat - near.lat, it.lon - near.lon) / .5) : 0;
      const exact = it.raw.split('|').includes(norm(query).replace(/\s+/g, '')) ? .25 : 0;
      out.push({ it, score: cover + exact + (it.kind === 9 && cover < .95 ? .03 : WEIGHT[it.kind]) + (it.names.length > 1 ? .04 : 0) - Math.min(.2, .025 * Math.max(0, it.own - e.n)) - .06 * far, cover });
    }
    out.sort((a, b) => b.score - a.score);
    const top = out[0]?.score || 0, res = [];
    for (const o of out) {
      if (o.score < top - .3 || res.length >= limit) break;
      // 同一地點的重複資料只留最前面的
      if (res.some(r => Math.hypot(r.it.lat - o.it.lat, r.it.lon - o.it.lon) < .0012 && r.it.kind !== 8 && o.it.kind !== 8 && o.cover <= r.cover)) continue;
      res.push(o);
    }
    return res.map(o => ({ names: o.it.names, lat: o.it.lat, lon: o.it.lon, kind: o.it.kind, score: o.score, cover: o.cover }));
  }
  // 給線上搜尋用的英文版本；沒有任何字能轉換時回傳空字串
  const english = q => { const g = split(norm(q)); return g.some(x => !x.latin && x.alt.length) ? g.flatMap(x => x.alt[0] || []).join(' ') : ''; };
  return { find, english, split: q => split(norm(q)) };
}

// 依介面語言挑要顯示的名稱
const SCRIPT = { 'zh-Hant': /[\u4e00-\u9fff]/, ja: /[ァ-ヶぁ-ん\u4e00-\u9fff]/, th: /[\u0e00-\u0e7f]/, en: /^[^\u0e00-\u0e7f\u3040-\u9fff]*[a-z]/i };
export function display(names, lang) {
  const latin = names.find(n => SCRIPT.en.test(n)), ja = lang === 'zh-Hant' ? n => !/[ァ-ヶぁ-ん]/.test(n) : () => true;
  const label = names.find(n => SCRIPT[lang].test(n) && ja(n)) || latin || names[0];
  return { label, other: [latin, names[0]].find(n => n && n !== label) || '', latin };
}
