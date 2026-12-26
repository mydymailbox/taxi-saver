import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITIES } from '../cities.js';
import { distanceFare, quote, rank, cityAt, autoTraffic, localTime } from '../fare.js';
import { dict } from '../i18n.js';
const [bkk, tpe] = CITIES;
const noonBKK = new Date('2026-12-26T05:00:00Z'), noonTPE = new Date('2026-12-26T04:00:00Z');

test('Grab 曼谷分段費率', () => {
  const r = bkk.fares.grab.rule;
  assert.equal(distanceFare(r, 1), 45);
  assert.equal(distanceFare(r, 6), 77);
  assert.equal(distanceFare(r, 10), 105);
  assert.equal(distanceFare(r, 50), 45 + 32 + 34 * 7 + 100);
});
test('曼谷跳表：10 公里 35 + 9×6.5', () => assert.equal(distanceFare(bkk.taxi, 10), 93.5));
test('曼谷：Bolt 低於 Grab，Uber 無服務', () => {
  const q = quote(bkk, 10, 15, 'normal', noonBKK), r = rank(q.rides);
  assert.equal(r.list[0].id, 'bolt'); assert.equal(r.list[0].price, 84); assert.equal(q.unavailable[0].id, 'uber');
});
test('台北：Bolt 公布費率與最低車資', () => {
  const b = q => q.rides.find(x => x.id === 'bolt');
  assert.equal(b(quote(tpe, 10, 20, 'normal', noonTPE)).mid, Math.round(48 + 250 + 27 * 3.2));
  assert.equal(b(quote(tpe, 0.5, 1, 'normal', noonTPE)).mid, 85);
});
test('台北：Uber 推算式能還原官網公布的平均車資（誤差 2% 內）', () => {
  const r = tpe.fares.uber.rule;
  for (const [km, min, fare] of [[11, 25, 442], [38, 36, 1196], [164, 120, 4803]])
    assert.ok(Math.abs(r.base + km * r.perKm + min * r.perMin - fare) / fare < 0.02);
});
test('台北：夜間、春節、2027/4 新運價', () => {
  const taxi = iso => quote(tpe, 1, 0, 'normal', new Date(iso)).taxi.mid;
  assert.equal(taxi('2026-12-26T04:00:00Z'), 85);
  assert.equal(taxi('2026-12-26T16:00:00Z'), 105);
  assert.equal(taxi('2027-02-05T04:00:00Z'), 135);
  assert.equal(taxi('2027-03-31T16:00:00Z'), 130);
});
test('填入實際價後改用實際價排序', () => {
  const { rides } = quote(bkk, 10, 15, 'normal', noonBKK);
  const r = rank(rides, { grab: 70, bolt: 95 });
  assert.equal(r.list[0].id, 'grab'); assert.equal(r.gap, 25); assert.ok(r.allActual);
  assert.equal(rank(rides, { grab: 70, bolt: 0 }).allActual, false);
});
test('城市範圍與自動路況', () => {
  assert.equal(cityAt({ lat: 13.69, lon: 100.75 }).id, 'bkk');
  assert.equal(cityAt({ lat: 35, lon: 139 }), null);
  assert.equal(autoTraffic(localTime('Asia/Bangkok', new Date('2026-12-28T01:00:00Z'))), 'peak');
  assert.equal(autoTraffic(localTime('Asia/Bangkok', noonBKK)), 'normal');
});
test('四種語言的文字都齊全', () => {
  const keys = Object.keys(dict.en).sort();
  for (const l of Object.keys(dict)) assert.deepEqual(Object.keys(dict[l]).sort(), keys, l);
  for (const c of CITIES) for (const p of c.places) assert.equal(p.length, 6);
});
