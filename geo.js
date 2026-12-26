// 地址文字與座標處理（純函式，方便測試）
import { haversineKm } from './fare.js?v=6';

export const metres = (a, b) => haversineKm(a, b) * 1000;
export const round6 = p => ({ ...p, lat: +(+p.lat).toFixed(6), lon: +(+p.lon).toFixed(6) });

// 門牌：台灣寫「信義路五段7號」，泰國寫「37/62 ซอย…」
export function address({ street, housenumber: n, countrycode }) {
  if (!street || !n) return street || '';
  return countrycode === 'TW' ? street + n + (/[號号]$/.test(n) ? '' : '號') : `${n} ${street}`;
}

export function photonLabel(f) {
  const a = f.properties, road = address(a), name = a.name || road;
  const area = [a.district, a.city || a.county, a.state].filter((x, i, l) => x && l.indexOf(x) === i).slice(0, 2);
  const sub = [road !== name && road, ...area].filter(x => x && x !== name).join(', ');
  return { name: name || sub, sub };
}

// 大型場所用名稱最好認；一般店家或民宅名稱不能當地址
const LANDMARK = /^(aerodrome|terminal|station|mall|department_store|hospital|hotel|university|attraction|museum|marketplace|bus_station)$/;
const JUNK = /^(waterway|natural|boundary|landuse|place)$/;

// 反查座標：先找 40 公尺內的門牌，再用路名，附近地標只當輔助說明
export function pickAddress(features, p) {
  const list = (features || []).filter(f => !JUNK.test(f.properties.osm_key) || f.properties.housenumber)
    .map(f => ({ a: f.properties, d: metres(p, { lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }) }))
    .sort((x, y) => x.d - y.d);
  const land = list.find(x => x.a.name && LANDMARK.test(x.a.osm_value) && x.d <= 60);
  const house = list.find(x => x.a.street && x.a.housenumber && x.d <= 40);
  const road = list.find(x => x.a.osm_key === 'highway' && x.a.name) || list.find(x => x.a.street);
  const near = list.find(x => x.a.name && x.a.osm_key !== 'highway' && x.d <= 60);
  const street = house ? address(house.a) : road ? (road.a.osm_key === 'highway' ? road.a.name : road.a.street) : '';
  const area = list[0] && [list[0].a.district, list[0].a.city].filter((x, i, l) => x && l.indexOf(x) === i).join(', ');
  if (land) return { name: land.a.name, sub: street || area || '', exact: true };
  if (street) return { name: street, sub: area || '', near: near && near.a.name !== street ? near.a.name : '', exact: !!house };
  return near ? { name: near.a.name, sub: area || '', exact: false } : null;
}
