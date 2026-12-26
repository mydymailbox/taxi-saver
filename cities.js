// 城市、平台與費率。要新增城市，照同樣格式加一筆即可。
// confidence: official = 平台或政府公布；derived = 由公開資料推算
// 空格要編成 %20，App 不一定認得「+」
const query = o => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

export const PLATFORMS = {
  uber: { name: 'Uber', color: '#111111', fills: 'both',
    android: 'com.ubercab', link: (a, b) => 'https://m.uber.com/ul/?' + new URLSearchParams({
      action: 'setPickup',
      'pickup[latitude]': a.lat, 'pickup[longitude]': a.lon, 'pickup[nickname]': a.name,
      'dropoff[latitude]': b.lat, 'dropoff[longitude]': b.lon, 'dropoff[nickname]': b.name }) },
  // Grab、Bolt 沒有公開文件：Grab 參數取自其報價回應裡的連結，Bolt 參數來自社群範例（上車點只能用目前位置）
  grab: { name: 'Grab', color: '#00A94F', fills: 'both',
    scheme: (a, b) => 'grab://open?' + query({ screenType: 'BOOKING',
      pickUpLatitude: a.lat, pickUpLongitude: a.lon, pickUpAddress: a.name,
      dropOffLatitude: b.lat, dropOffLongitude: b.lon, dropOffAddress: b.name }),
    android: 'com.grabtaxi.passenger', ios: 'https://apps.apple.com/th/app/grab-superapp/id647268330' },
  bolt: { name: 'Bolt', color: '#2B8659', fills: 'to',
    scheme: (a, b) => 'taxify://action/bookaride?' + query({ pickup: 'my_location',
      dropoff_latitude: b.lat, dropoff_longitude: b.lon, dropoff_title: b.name }),
    android: 'ee.mtakso.client', ios: 'https://apps.apple.com/app/bolt/id675033630' },
};

export const storeUrl = (p, os) => os === 'ios' ? p.ios : 'https://play.google.com/store/apps/details?id=' + p.android;

// 直接開 App 的網址。Android 沒安裝時由系統轉到商店；iOS 沒有這種機制，畫面上另外放商店連結
export function appUrl(p, a, b, os) {
  if (p.link) return p.link(a, b);
  if (os === 'desktop') return storeUrl(p, os);
  const url = p.scheme(a, b);
  if (os === 'ios') return url;
  const [scheme, rest] = url.split('://');
  return `intent://${rest}#Intent;scheme=${scheme};package=${p.android};S.browser_fallback_url=${encodeURIComponent(storeUrl(p, os))};end`;
}

// 分段里程：[上限公里, 每公里價]
const grabBangkok = { type: 'tiers', base: 45, baseKm: 2, tiers: [[6, 8], [40, 7], [Infinity, 10]] };

export const CITIES = [
  {
    id: 'bkk', tz: 'Asia/Bangkok', currency: 'THB', symbol: '฿', center: [13.7463, 100.5347],
    box: [13.4, 100.2, 14.2, 101.0], tolls: true,
    // 路況係數：實際時間 ÷ 順暢時間（推估值）
    traffic: { quiet: 1.15, normal: 1.6, peak: 2.2 },
    // 一般時段的公布費率偏低：一筆約 36 公里的 Bolt 實際原價是公式的 1.47 倍。只有單筆，所以估價小幅上調、範圍放寬
    surge: { normal: [1, 1.2, 1.5] },
    fares: {
      grab: { service: 'GrabCar / JustGrab', confidence: 'official', rule: grabBangkok,
        source: 'https://www.grab.com/th/blog/pha-pi-du-withi-kar-reiyk-grab/' },
      // 多個來源指出 Bolt 比 Grab 便宜約 20–30%，取 Grab 公布費率的 0.8 倍
      bolt: { service: 'Bolt / Economy', confidence: 'derived', rule: grabBangkok, scale: 0.8, note: 'boltTaxi',
        source: 'https://www.thailandstarterkit.com/transportation/grab-bolt-taxis-bangkok/' },
      uber: { unavailable: 'uberTH' },
    },
    taxi: { type: 'meter', base: 35, baseKm: 1, tiers: [[10, 6.5], [20, 7], [40, 8], [60, 8.5], [80, 9], [Infinity, 10.5]],
      perSlowMin: 3, source: 'https://www.thailandstarterkit.com/transportation/grab-bolt-taxis-bangkok/' },
    places: [
      ['素萬那普機場 BKK', 'Suvarnabhumi Airport (BKK)', 'สนามบินสุวรรณภูมิ', 'スワンナプーム空港', 13.6929, 100.7508],
      ['廊曼機場 DMK', 'Don Mueang Airport (DMK)', 'สนามบินดอนเมือง', 'ドンムアン空港', 13.9195, 100.6015],
      ['暹羅百麗宮', 'Siam Paragon', 'สยามพารากอน', 'サイアム・パラゴン', 13.7457, 100.5348],
      ['CentralWorld', 'CentralWorld', 'เซ็นทรัลเวิลด์', 'セントラルワールド', 13.7466, 100.5403],
      ['ICONSIAM 暹羅天地', 'ICONSIAM', 'ไอคอนสยาม', 'アイコンサイアム', 13.7267, 100.5100],
      ['Terminal 21（Asok）', 'Terminal 21 Asok', 'เทอร์มินอล 21 อโศก', 'ターミナル21 アソーク', 13.7377, 100.5604],
      ['EmQuartier（Phrom Phong）', 'EmQuartier', 'เอ็มควอเทียร์', 'エムクオーティエ', 13.7317, 100.5698],
      ['恰圖恰週末市集', 'Chatuchak Weekend Market', 'ตลาดนัดจตุจักร', 'チャトゥチャック市場', 13.7979, 100.5498],
      ['大皇宮', 'Grand Palace', 'พระบรมมหาราชวัง', '王宮', 13.7500, 100.4913],
      ['考山路', 'Khaosan Road', 'ถนนข้าวสาร', 'カオサン通り', 13.7589, 100.4973],
      ['曼谷中央車站（Krung Thep Aphiwat）', 'Krung Thep Aphiwat Station', 'สถานีกลางกรุงเทพอภิวัฒน์', 'クルンテープ・アピワット中央駅', 13.8037, 100.5410],
      ['Asiatique 河濱夜市', 'Asiatique The Riverfront', 'เอเชียทีค', 'アジアティーク', 13.7046, 100.5040],
    ],
  },
  {
    id: 'tpe', tz: 'Asia/Taipei', currency: 'TWD', symbol: 'NT$', center: [25.0478, 121.5170],
    box: [24.8, 121.38, 25.3, 122.0], tolls: true,
    traffic: { quiet: 1.1, normal: 1.35, peak: 1.7 },
    fares: {
      // 由 Uber 官網公布的三條路線平均車資（11 km、38 km、164 km）聯立推算
      uber: { service: '菁英優步 UberX', confidence: 'derived', rule: { type: 'linear', base: 79, perKm: 26.8, perMin: 2.7, min: 85 },
        source: 'https://www.uber.com/global/zh-tw/r/routes/banqiao-nwt-tw-to-taipei-tpe-tw/' },
      bolt: { service: '經典博特 Bolt', confidence: 'official', rule: { type: 'linear', base: 48, perKm: 25, perMin: 3.2, perMinPeak: 3.5, min: 85 },
        source: 'https://bolt.eu/zh-tw/driver/guide/fare/' },
      grab: { unavailable: 'grabTW' },
    },
    taxi: { type: 'meter', base: 85, baseKm: 1.25, tiers: [[Infinity, 25]], perSlowMin: 5,
      from: { '2027-04-01': { base: 100 } },
      source: 'https://pto.gov.taipei/News_Content.aspx?n=6B4D38874E971F4B&s=63C0CCF302898D25' },
    // 每趟固定加收：夜間 23–06；春節 2027/2/1–2/10
    surcharge: ({ hour, date }) => {
      let s = 0;
      if (hour >= 23 || hour < 6) s += date >= '2027-04-01' ? 30 : 20;
      if (date >= '2027-02-01' && date <= '2027-02-10') s += 50;
      return s;
    },
    places: [
      ['台北車站', 'Taipei Main Station', 'สถานีหลักไทเป', '台北駅', 25.0478, 121.5170],
      ['桃園國際機場 TPE', 'Taoyuan Airport (TPE)', 'สนามบินเถาหยวน', '桃園空港', 25.0777, 121.2328],
      ['松山機場 TSA', 'Songshan Airport (TSA)', 'สนามบินซงซาน', '松山空港', 25.0634, 121.5522],
      ['台北 101', 'Taipei 101', 'ไทเป 101', '台北101', 25.0330, 121.5643],
      ['西門町', 'Ximending', 'ซีเหมินติง', '西門町', 25.0421, 121.5074],
      ['故宮博物院', 'National Palace Museum', 'พิพิธภัณฑ์พระราชวัง', '故宮博物院', 25.1024, 121.5485],
      ['士林夜市', 'Shilin Night Market', 'ตลาดกลางคืนซื่อหลิน', '士林夜市', 25.0880, 121.5242],
      ['饒河街夜市', 'Raohe Night Market', 'ตลาดกลางคืนเหราเหอ', '饒河街夜市', 25.0509, 121.5775],
      ['板橋車站', 'Banqiao Station', 'สถานีป่านเฉียว', '板橋駅', 25.0143, 121.4638],
      ['南港車站', 'Nangang Station', 'สถานีหนานกัง', '南港駅', 25.0530, 121.6070],
      ['臺北大巨蛋', 'Taipei Dome', 'ไทเปโดม', '台北ドーム', 25.0430, 121.5580],
      ['台北市立動物園', 'Taipei Zoo', 'สวนสัตว์ไทเป', '台北市立動物園', 24.9985, 121.5803],
    ],
  },
];
