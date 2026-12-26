"""產生 data/ 內的離線地名索引。資料來源與授權見 data/README.md。
用法：python tools/build.py <idx-目錄>（idx-bkk.json、idx-tpe.json 由 Overture Maps 擷取）"""
import json, sys, pathlib
from opencc import OpenCC
t2s = OpenCC('t2s'); root = pathlib.Path(__file__).parent.parent; src = pathlib.Path(sys.argv[1])
terms = {}
for l in (root / 'tools/terms.txt').read_text().splitlines():
    if not l or l[0] == '#': continue
    en, *rest = l.split('|')
    for r in rest:
        for k in r.split(','):
            k = t2s.convert(k.strip()).lower()
            if k and en not in terms.setdefault(k, []): terms[k].append(en)
chars = {}
raw = (root / 'tools/terms.txt').read_text()
for c in ('bkk', 'tpe'): raw += (src / f'idx-{c}.json').read_text()
raw += ''.join(chr(i) for i in range(0x4e00, 0x9fa6))
for ch in set(raw):
    s = t2s.convert(ch)
    if s != ch and len(s) == 1: chars[ch] = s
(root / 'data/terms.json').write_text(json.dumps({'terms': terms, 'from': ''.join(chars), 'to': ''.join(chars.values())}, ensure_ascii=False, separators=(',', ':')))
print(len(terms), len(chars))

# 機場範圍的中心點在跑道上，改用 cities.js 的航廈位置
DROP = {'suvarnabhumi airport', 'suvarnabhumi international airport', 'don mueang international airport', 'don mueang airport', 'ท่าอากาศยานสุวรรณภูมิ', 'ท่าอากาศยานดอนเมือง', '臺北松山機場', '松山機場', 'taipei songshan airport', '臺灣桃園國際機場', '桃園國際機場', 'taiwan taoyuan international airport'}
# 資料裡缺少或位置不對的重要地點
EXTRA = {'bkk': [['四面佛（伊拉旺神壇）|Erawan Shrine|ศาลท้าวมหาพรหมเอราวัณ|ศาลท้าวมหาพรหม|エラワン廟', 1374435, 10054040, 9]], 'tpe': []}
for c in ('bkk', 'tpe'):
    rows = EXTRA[c] + [r for r in json.loads((src / f'idx-{c}.json').read_text()) if not {n.strip().lower() for n in r[0].split('|')} & DROP]
    (root / f'data/{c}.json').write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':'))); print(c, len(rows))
