export const LANGS = { 'zh-Hant': '繁體中文', en: 'English', th: 'ไทย', ja: '日本語' };
const T = {
  'zh-Hant': {
    title: '計程車省省吧', from: '上車地點', to: '目的地', fromPh: '輸入地點，或使用定位', toPh: '要去哪裡？',
    locate: '使用我的位置', swap: '上下車對調', myPos: '我的位置', pinned: '地圖上的點', popular: '常用地點',
    pickMap: '在地圖上選', cancel: '取消',
    traffic: '路況', auto: '自動', quiet: '順暢', normal: '一般', peak: '尖峰／下雨',
    
    cheapestEst: '最便宜', cheapestReal: '最便宜', cheapestMix: '目前最便宜', save: '比 {p} 省約 {x}', saveReal: '比 {p} 省 {x}',
    close: '兩家差距不到一成，建議兩個 App 都看一下再叫車。', same: '兩家價格相同',
    est: '估計', realTag: '實際價', official: '依公布費率', derived: '由公開資料推算',
    enter: '{p} 的實際價格', boltTaxi: 'Bolt 裡的「Taxi」車型有時更便宜，顯示的是價格範圍，開啟後可一起比較。', open: '開啟 {p}', copied: '目的地已複製，App 沒帶入時可直接貼上', fillBoth: '上車點和目的地會自動帶入', fillTo: '目的地會自動帶入，上車點用你的目前位置', store: '還沒安裝 {p}？', phoneOnly: '請用手機開啟，才能直接進入 App。',
    trip: '{km} 公里・約 {min} 分鐘', roughTrip: '路線服務沒有回應，距離以直線粗估', taxiRef: '路邊計程車', taxiCheaper: '跳表可能更便宜',
    source: '費率來源', uberTH: 'Uber 在泰國沒有服務', grabTW: 'Grab 在台灣沒有服務',
    disclaimer: '這裡是依公開費率算出的估計價，不是平台的即時報價。實際價格會因供需、優惠碼而不同。', tolls: '未含過路費。', extra: '已含夜間或春節加成 {x}。',
    unsupported: '上車地點不在支援範圍。目前支援曼谷都會區和台北、新北、基隆。',
    far: '兩點距離太遠或太近，無法估價。', noRoute: '找不到可以開車的路線。',
    noResult: '找不到這個地點，換個名稱或直接點地圖。', searchFail: '搜尋暫時無法使用，請點地圖選點。', searchAlt: '搜尋沒有回應，改用備援搜尋「{q}」', searching: '搜尋中…', calc: '計算中…',
    geoDenied: '沒有定位權限。請在瀏覽器設定開啟，或手動輸入地點。', geoFail: '暫時抓不到位置，請手動輸入地點。',
    install: '安裝 App', ok: '知道了',
    offline: '目前離線，無法搜尋地點或規劃路線。', lang: '語言',
    settings: '設定', zoomIn: '放大', zoomOut: '縮小', dragMap: '拖曳地圖，把圖釘對準位置', okFrom: '確認上車地點', okTo: '確認目的地', finding: '正在查地址…', near: '靠近 {p}', weakGps: '定位誤差約 {m} 公尺，請拖曳地圖對準上車地點', recentPop: '最近與常用地點', choose: '選擇平台', tuneFrom: '在地圖上調整上車點', tuneTo: '在地圖上調整目的地', copiedFrom: '上車地點已複製，可在 App 貼上', fillFar: '{p} 會從你的目前位置上車，離你選的上車點 {x}。請在 {p} 改上車點，名稱會先複製好。', offRoad: '{p}離車道約 {x}，建議微調到路邊。',
    homeP: '住家', work: '公司', add: '設定', airport: '機場', whereHint: '輸入目的地', setFrom: '選擇位置', promo: '放到主畫面，用起來更像 App', promoSub: '全螢幕開啟，沒有網址列。', promoGo: '看怎麼加入', setPlace: '設定{p}', okSave: '儲存這個位置', savedAs: '已儲存{p}', locating: '正在找你的位置…', changePlace: '更換地點', weakTap: '定位誤差約 ±{m} 公尺。點這裡對準上車點。', realRow: '填入 {p} 的實際價格', how: '價格怎麼算', enterHelp: '填折扣後的價格，會重新排出最便宜的平台。', update: '更新比價', sawPrice: '{p} 顯示多少錢？', later: '先不填', notSet: '尚未設定', remove: '移除', myPlaces: '我的地點', clearRecent: '清除最近地點', cleared: '已清除', back: '返回', expand: '展開或收起', ios1: '點瀏覽器的「分享」', ios2: '選「加入主畫面」', ios3: '保持開啟「以網頁 App 開啟」，再點「加入」', iosAlt: '找不到這個選項時，改用 Safari 開啟這個網頁再試一次。', and1: '打開瀏覽器選單', and2: '選「安裝應用程式」或「加到主畫面」',
    coupons: '我的優惠券', couponN: '{n} 張可用', couponCut: '優惠券已折 {x}', couponUse: '叫車前，請在 {p} 選用「{c}」', offPct: '{v}% 折扣', offPctMax: '{v}% 折扣，最多 {m}', offCash: '折 {m}', ridesLeft: '剩 {n} 趟', untilDay: '{d} 到期', couponHelp: '比價時會自動選折最多的一張。資料只存在這支手機。', couponNone: '加入 App 裡的優惠券，比價就會用折扣後的價格。資料只存在這支手機。', usedOne: '用掉一趟', expired: '已過期', couponAdd: '新增優惠券', cpApp: '平台', cpKind: '折扣方式', cpValue: '折扣', cpMax: '最多折', cpRides: '剩餘趟數', cpUntil: '到期日', optional: '可不填', couponImport: '加入 {n} 張優惠券？', couponSave: '加入',
  },
  en: {
    title: 'Taxi Saver', from: 'Pickup', to: 'Destination', fromPh: 'Enter a place or use your location', toPh: 'Where to?',
    locate: 'Use my location', swap: 'Swap pickup and destination', myPos: 'My location', pinned: 'Point on map', popular: 'Popular places',
    pickMap: 'Pick on map', cancel: 'Cancel',
    traffic: 'Traffic', auto: 'Auto', quiet: 'Light', normal: 'Normal', peak: 'Rush / rain',
    
    cheapestEst: 'Cheapest', cheapestReal: 'Cheapest', cheapestMix: 'Cheapest so far', save: 'About {x} less than {p}', saveReal: '{x} less than {p}',
    close: 'Less than 10% apart. Check both apps before you book.', same: 'Same price',
    est: 'Estimate', realTag: 'Actual', official: 'From published rates', derived: 'Derived from public data',
    enter: 'Actual {p} price', boltTaxi: 'The Taxi option in Bolt can be cheaper. It shows a price range, so compare it there too.', open: 'Open {p}', copied: 'Destination copied. Paste it if the app left it empty.', fillBoth: 'Pickup and destination are filled in for you', fillTo: 'Destination is filled in. Pickup is your current location.', store: 'Need the {p} app?', phoneOnly: 'Use a phone to open the app directly.',
    trip: '{km} km · about {min} min', roughTrip: 'Routing is not responding, so distance is a rough guess', taxiRef: 'Street taxi', taxiCheaper: 'The meter may be cheaper',
    source: 'Rate source', uberTH: 'Uber does not operate in Thailand', grabTW: 'Grab does not operate in Taiwan',
    disclaimer: 'These are estimates from public rates, not live quotes. Actual prices vary with demand and promo codes.', tolls: 'Tolls not included.', extra: 'Includes a night or holiday surcharge of {x}.',
    unsupported: 'Pickup is outside the supported area: Greater Bangkok, and Taipei, New Taipei and Keelung.',
    far: 'The two points are too far apart or too close to price.', noRoute: 'No driving route found.',
    noResult: 'No match. Try another name or tap the map.', searchFail: 'Search is unavailable. Tap the map instead.', searchAlt: 'Search did not respond. Try backup search for “{q}”', searching: 'Searching…', calc: 'Calculating…',
    geoDenied: 'Location is blocked. Allow it in your browser settings, or type a place.', geoFail: 'Could not get your location. Type a place instead.',
    install: 'Install app', ok: 'Got it',
    offline: 'You are offline. Search and routing need a connection.', lang: 'Language',
    settings: 'Settings', zoomIn: 'Zoom in', zoomOut: 'Zoom out', dragMap: 'Move the map to place the pin', okFrom: 'Confirm pickup', okTo: 'Confirm destination', finding: 'Finding address…', near: 'Near {p}', weakGps: 'Location is only accurate to about {m} m. Move the map to your pickup.', recentPop: 'Recent and popular places', choose: 'Choose a ride', tuneFrom: 'Adjust pickup on map', tuneTo: 'Adjust destination on map', copiedFrom: 'Pickup copied. Paste it in the app.', fillFar: '{p} picks up at your current location, {x} from the pickup you chose. Change it in {p}; the name will be copied.', offRoad: '{p} is about {x} from a road. Move it to the roadside.',
    homeP: 'Home', work: 'Work', add: 'Add', airport: 'Airport', whereHint: 'Enter a destination', setFrom: 'Choose a place', promo: 'Add to your Home Screen', promoSub: 'Opens full screen, with no address bar.', promoGo: 'Show me how', setPlace: 'Set {p}', okSave: 'Save this place', savedAs: '{p} saved', locating: 'Finding your location…', changePlace: 'Change place', weakTap: 'Location is accurate to ±{m} m. Tap to adjust your pickup.', realRow: 'Enter the price in {p}', how: 'How prices are estimated', enterHelp: 'Enter the price after any discount to compare again.', update: 'Update prices', sawPrice: 'What price did {p} show?', later: 'Not now', notSet: 'Not set', remove: 'Remove', myPlaces: 'My places', clearRecent: 'Clear recent places', cleared: 'Cleared', back: 'Back', expand: 'Expand or collapse', ios1: 'Tap Share in your browser', ios2: 'Choose Add to Home Screen', ios3: 'Keep Open as Web App on, then tap Add', iosAlt: 'If you don’t see it, open this page in Safari and try again.', and1: 'Open the browser menu', and2: 'Choose Install app or Add to Home screen',
    coupons: 'My coupons', couponN: '{n} available', couponCut: 'Coupon −{x}', couponUse: 'Before booking, select “{c}” in {p}', offPct: '{v}% off', offPctMax: '{v}% off, up to {m}', offCash: '{m} off', ridesLeft: '{n} rides left', untilDay: 'Until {d}', couponHelp: 'The coupon that saves the most is used. Saved only on this phone.', couponNone: 'Add coupons from your ride apps to compare discounted prices. Saved only on this phone.', usedOne: 'Use one', expired: 'Expired', couponAdd: 'Add coupon', cpApp: 'App', cpKind: 'Type', cpValue: 'Discount', cpMax: 'Maximum', cpRides: 'Rides left', cpUntil: 'Expires', optional: 'Optional', couponImport: 'Add {n} coupons?', couponSave: 'Add',
  },
  th: {
    title: 'แท็กซี่ประหยัด', from: 'จุดรับ', to: 'ปลายทาง', fromPh: 'พิมพ์สถานที่ หรือใช้ตำแหน่งของคุณ', toPh: 'จะไปที่ไหน',
    locate: 'ใช้ตำแหน่งของฉัน', swap: 'สลับจุดรับและปลายทาง', myPos: 'ตำแหน่งของฉัน', pinned: 'จุดบนแผนที่', popular: 'สถานที่ยอดนิยม',
    pickMap: 'เลือกบนแผนที่', cancel: 'ยกเลิก',
    traffic: 'การจราจร', auto: 'อัตโนมัติ', quiet: 'คล่องตัว', normal: 'ปกติ', peak: 'เร่งด่วน / ฝนตก',
    
    cheapestEst: 'ถูกที่สุด', cheapestReal: 'ถูกที่สุด', cheapestMix: 'ถูกที่สุดตอนนี้', save: 'ถูกกว่า {p} ประมาณ {x}', saveReal: 'ถูกกว่า {p} {x}',
    close: 'ราคาต่างกันไม่ถึง 10% ควรเช็กทั้งสองแอปก่อนเรียกรถ', same: 'ราคาเท่ากัน',
    est: 'ประมาณการ', realTag: 'ราคาจริง', official: 'ตามอัตราที่ประกาศ', derived: 'คำนวณจากข้อมูลสาธารณะ',
    enter: 'ราคาจริงใน {p}', boltTaxi: 'ตัวเลือก Taxi ใน Bolt บางครั้งถูกกว่า โดยแสดงเป็นช่วงราคา ลองเทียบในแอปด้วย', open: 'เปิด {p}', copied: 'คัดลอกปลายทางแล้ว ถ้าแอปไม่กรอกให้ วางได้เลย', fillBoth: 'กรอกจุดรับและปลายทางให้อัตโนมัติ', fillTo: 'กรอกปลายทางให้ จุดรับคือตำแหน่งปัจจุบัน', store: 'ยังไม่มีแอป {p}?', phoneOnly: 'ใช้มือถือเพื่อเปิดแอปโดยตรง',
    trip: '{km} กม. · ประมาณ {min} นาที', roughTrip: 'ระบบเส้นทางไม่ตอบสนอง ระยะทางเป็นค่าประมาณคร่าว ๆ', taxiRef: 'แท็กซี่มิเตอร์', taxiCheaper: 'มิเตอร์อาจถูกกว่า',
    source: 'ที่มาของอัตรา', uberTH: 'Uber ไม่มีบริการในประเทศไทย', grabTW: 'Grab ไม่มีบริการในไต้หวัน',
    disclaimer: 'ราคานี้คำนวณจากอัตราสาธารณะ ไม่ใช่ราคาจริงจากแอป ราคาจริงขึ้นอยู่กับความต้องการและโค้ดส่วนลด', tolls: 'ไม่รวมค่าทางด่วน', extra: 'รวมค่าบริการกลางคืนหรือเทศกาล {x}',
    unsupported: 'จุดรับอยู่นอกพื้นที่ รองรับกรุงเทพฯ และปริมณฑล กับไทเป นิวไทเป และจีหลง',
    far: 'ระยะทางไกลหรือใกล้เกินไป ประเมินราคาไม่ได้', noRoute: 'ไม่พบเส้นทางสำหรับรถยนต์',
    noResult: 'ไม่พบสถานที่ ลองชื่ออื่นหรือแตะแผนที่', searchFail: 'ค้นหาไม่ได้ชั่วคราว กรุณาแตะแผนที่', searchAlt: 'การค้นหาไม่ตอบสนอง ลองค้นหาสำรอง “{q}”', searching: 'กำลังค้นหา…', calc: 'กำลังคำนวณ…',
    geoDenied: 'ไม่ได้รับสิทธิ์ตำแหน่ง เปิดในการตั้งค่าเบราว์เซอร์ หรือพิมพ์สถานที่', geoFail: 'หาตำแหน่งไม่ได้ กรุณาพิมพ์สถานที่',
    install: 'ติดตั้งแอป', ok: 'เข้าใจแล้ว',
    offline: 'คุณออฟไลน์อยู่ การค้นหาและเส้นทางต้องใช้อินเทอร์เน็ต', lang: 'ภาษา',
    settings: 'ตั้งค่า', zoomIn: 'ซูมเข้า', zoomOut: 'ซูมออก', dragMap: 'เลื่อนแผนที่ให้หมุดตรงจุด', okFrom: 'ยืนยันจุดรับ', okTo: 'ยืนยันปลายทาง', finding: 'กำลังหาที่อยู่…', near: 'ใกล้ {p}', weakGps: 'ตำแหน่งคลาดเคลื่อนประมาณ {m} เมตร เลื่อนแผนที่ให้ตรงจุดรับ', recentPop: 'สถานที่ล่าสุดและยอดนิยม', choose: 'เลือกแพลตฟอร์ม', tuneFrom: 'ปรับจุดรับบนแผนที่', tuneTo: 'ปรับปลายทางบนแผนที่', copiedFrom: 'คัดลอกจุดรับแล้ว นำไปวางในแอปได้เลย', fillFar: '{p} จะรับที่ตำแหน่งปัจจุบัน ห่างจากจุดรับที่เลือก {x} โปรดเปลี่ยนใน {p} เราจะคัดลอกชื่อไว้ให้', offRoad: '{p}ห่างจากถนนประมาณ {x} ควรปรับไปที่ริมถนน',
    homeP: 'บ้าน', work: 'ที่ทำงาน', add: 'เพิ่ม', airport: 'สนามบิน', whereHint: 'ใส่ปลายทาง', setFrom: 'เลือกสถานที่', promo: 'เพิ่มลงหน้าจอโฮม', promoSub: 'เปิดเต็มจอ ไม่มีแถบที่อยู่เว็บ', promoGo: 'ดูวิธีเพิ่ม', setPlace: 'ตั้งค่า{p}', okSave: 'บันทึกสถานที่นี้', savedAs: 'บันทึก{p}แล้ว', locating: 'กำลังหาตำแหน่งของคุณ…', changePlace: 'เปลี่ยนสถานที่', weakTap: 'ตำแหน่งคลาดเคลื่อน ±{m} ม. แตะเพื่อปรับจุดรับ', realRow: 'กรอกราคาจริงใน {p}', how: 'คิดราคาอย่างไร', enterHelp: 'กรอกราคาหลังหักส่วนลดเพื่อเปรียบเทียบใหม่', update: 'อัปเดตราคา', sawPrice: '{p} แสดงราคาเท่าไร', later: 'ไว้ทีหลัง', notSet: 'ยังไม่ได้ตั้ง', remove: 'ลบ', myPlaces: 'สถานที่ของฉัน', clearRecent: 'ล้างสถานที่ล่าสุด', cleared: 'ล้างแล้ว', back: 'กลับ', expand: 'ขยายหรือย่อ', ios1: 'แตะ “แชร์” ในเบราว์เซอร์', ios2: 'เลือก “เพิ่มไปยังหน้าจอโฮม”', ios3: 'เปิด “เปิดเป็นเว็บแอป” ไว้ แล้วแตะ “เพิ่ม”', iosAlt: 'หากไม่พบ ให้เปิดหน้านี้ใน Safari แล้วลองอีกครั้ง', and1: 'เปิดเมนูเบราว์เซอร์', and2: 'เลือก “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก”',
    coupons: 'คูปองของฉัน', couponN: 'ใช้ได้ {n} ใบ', couponCut: 'คูปอง −{x}', couponUse: 'ก่อนเรียกรถ เลือก “{c}” ใน {p}', offPct: 'ลด {v}%', offPctMax: 'ลด {v}% สูงสุด {m}', offCash: 'ลด {m}', ridesLeft: 'เหลือ {n} เที่ยว', untilDay: 'ถึง {d}', couponHelp: 'ระบบเลือกคูปองที่ลดมากที่สุดให้ ข้อมูลเก็บไว้ในโทรศัพท์นี้เท่านั้น', couponNone: 'เพิ่มคูปองจากแอปเรียกรถ เพื่อเทียบราคาหลังหักส่วนลด ข้อมูลเก็บไว้ในโทรศัพท์นี้เท่านั้น', usedOne: 'ใช้ 1 เที่ยว', expired: 'หมดอายุ', couponAdd: 'เพิ่มคูปอง', cpApp: 'แอป', cpKind: 'ประเภท', cpValue: 'ส่วนลด', cpMax: 'ลดสูงสุด', cpRides: 'เที่ยวที่เหลือ', cpUntil: 'วันหมดอายุ', optional: 'ไม่บังคับ', couponImport: 'เพิ่มคูปอง {n} ใบไหม', couponSave: 'เพิ่ม',
  },
  ja: {
    title: 'タクシー節約', from: '乗車地', to: '目的地', fromPh: '場所を入力、または現在地を使用', toPh: 'どこへ行きますか？',
    locate: '現在地を使う', swap: '乗車地と目的地を入れ替え', myPos: '現在地', pinned: '地図上の地点', popular: 'よく使う場所',
    pickMap: '地図で選ぶ', cancel: 'キャンセル',
    traffic: '道路状況', auto: '自動', quiet: '空いている', normal: '普通', peak: '混雑・雨',
    
    cheapestEst: '最安', cheapestReal: '最安', cheapestMix: '現時点の最安', save: '{p} より約 {x} お得', saveReal: '{p} より {x} お得',
    close: '差は1割未満です。両方のアプリを確認してから呼んでください。', same: '同じ料金',
    est: '概算', realTag: '実際の料金', official: '公表料金で計算', derived: '公開情報から推計',
    enter: '{p} の実際の料金', boltTaxi: 'Bolt の「Taxi」のほうが安いこともあります。料金は幅で表示されるので、アプリで比べてください。', open: '{p} を開く', copied: '目的地をコピーしました。未入力なら貼り付けてください。', fillBoth: '乗車地と目的地は自動で入力されます', fillTo: '目的地は自動入力、乗車地は現在地になります', store: '{p} をお持ちでない方', phoneOnly: 'アプリを直接開くにはスマホをご利用ください。',
    trip: '{km} km・約 {min} 分', roughTrip: '経路サービスが応答しないため、距離は大まかな推定です', taxiRef: '流しのタクシー', taxiCheaper: 'メーターの方が安い可能性あり',
    source: '料金の出典', uberTH: 'Uber はタイでは利用できません', grabTW: 'Grab は台湾では利用できません',
    disclaimer: '公開料金から計算した概算で、各社のリアルタイム料金ではありません。実際の料金は需要やクーポンで変わります。', tolls: '通行料は含みません。', extra: '夜間・祝日の加算 {x} を含みます。',
    unsupported: '乗車地が対象エリア外です。対応エリアはバンコク首都圏と、台北・新北・基隆です。',
    far: '距離が遠すぎるか近すぎるため、計算できません。', noRoute: '車で行ける経路が見つかりません。',
    noResult: '見つかりません。別の名前で試すか、地図をタップしてください。', searchFail: '検索を利用できません。地図をタップしてください。', searchAlt: '検索が応答しません。予備の検索で「{q}」を探す', searching: '検索中…', calc: '計算中…',
    geoDenied: '位置情報が許可されていません。ブラウザの設定で許可するか、場所を入力してください。', geoFail: '現在地を取得できません。場所を入力してください。',
    install: 'アプリを追加', ok: 'OK',
    offline: 'オフラインです。検索と経路には接続が必要です。', lang: '言語',
    settings: '設定', zoomIn: '拡大', zoomOut: '縮小', dragMap: '地図を動かしてピンを合わせてください', okFrom: '乗車地を確定', okTo: '目的地を確定', finding: '住所を検索中…', near: '{p} 付近', weakGps: '位置情報の誤差は約 {m} m です。地図を動かして乗車地に合わせてください。', recentPop: '最近・よく使う場所', choose: '配車サービスを選ぶ', tuneFrom: '地図で乗車地を調整', tuneTo: '地図で目的地を調整', copiedFrom: '乗車地をコピーしました。アプリに貼り付けてください。', fillFar: '{p} の乗車地は現在地になり、選んだ地点から {x} 離れています。{p} で変更してください。名前はコピーされます。', offRoad: '{p}は道路から約 {x} 離れています。道路沿いに調整してください。',
    homeP: '自宅', work: '職場', add: '追加', airport: '空港', whereHint: '目的地を入力', setFrom: '場所を選ぶ', promo: 'ホーム画面に追加', promoSub: 'アドレスバーなしの全画面で開きます。', promoGo: '追加方法を見る', setPlace: '{p}を設定', okSave: 'この場所を保存', savedAs: '{p}を保存しました', locating: '現在地を取得中…', changePlace: '場所を変更', weakTap: '位置の誤差は ±{m} m です。タップして乗車地を調整してください。', realRow: '{p} の実際の料金を入力', how: '料金の計算方法', enterHelp: '割引後の料金を入力すると、もう一度比較します。', update: '料金を更新', sawPrice: '{p} の料金はいくらでしたか？', later: 'あとで', notSet: '未設定', remove: '削除', myPlaces: '登録した場所', clearRecent: '最近の場所を消去', cleared: '消去しました', back: '戻る', expand: '広げる・たたむ', ios1: 'ブラウザの「共有」をタップ', ios2: '「ホーム画面に追加」を選ぶ', ios3: '「Webアプリとして開く」をオンのまま「追加」をタップ', iosAlt: '見つからない場合は、Safari でこのページを開いてお試しください。', and1: 'ブラウザのメニューを開く', and2: '「アプリをインストール」または「ホーム画面に追加」を選ぶ',
    coupons: 'クーポン', couponN: '{n} 枚利用可', couponCut: 'クーポン −{x}', couponUse: '予約前に {p} で「{c}」を選んでください', offPct: '{v}% オフ', offPctMax: '{v}% オフ（最大 {m}）', offCash: '{m} 引き', ridesLeft: '残り {n} 回', untilDay: '{d} まで', couponHelp: '割引額が最も大きいクーポンを自動で使います。データはこの端末だけに保存されます。', couponNone: '配車アプリのクーポンを追加すると、割引後の料金で比較します。データはこの端末だけに保存されます。', usedOne: '1回使った', expired: '期限切れ', couponAdd: 'クーポンを追加', cpApp: 'アプリ', cpKind: '割引の種類', cpValue: '割引', cpMax: '割引の上限', cpRides: '残り回数', cpUntil: '有効期限', optional: '任意', couponImport: 'クーポンを {n} 枚追加しますか？', couponSave: '追加',
  },
};
export function pickLang() {
  const q = new URLSearchParams(location.search).get('lang');
  let saved; try { saved = localStorage.getItem('lang'); } catch {}
  for (const l of [q, saved, ...navigator.languages]) {
    if (!l) continue;
    const hit = Object.keys(LANGS).find(k => k === l || k.slice(0, 2) === l.slice(0, 2).toLowerCase());
    if (hit) return hit;
  }
  return 'en';
}
export const dict = T;
export const tr = (lang, key, v = {}) => (T[lang][key] ?? T.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
