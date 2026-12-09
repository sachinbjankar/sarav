"""अंदाज-पेपर 2–6 (गट-क संयुक्त पूर्व) तयार करतो → public/pyq/sambhav-grc-2027-{2..6}.json + .ex.json, model.json अद्ययावत.
चालवा: python3 -I content/sambhav/build.py  (repo root मधून)"""
import json, os, random, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PYQ = os.path.join(ROOT, 'public', 'pyq')

def load(name):
    ns = {}
    exec(open(os.path.join(HERE, name), encoding='utf-8').read(), ns)
    return ns

ca = load('ca.py')['CA']
it = load('itihas.py')['Q']
rj = load('rajya.py')['Q']
vd = load('vidnyan.py')['Q']
ar = load('artha.py')['Q']
bg_ns = load('bhugol.py'); bh, X = bg_ns['Q'], bg_ns['X']
G = load('ganit.py')['G']

def norm(t):  # (s, q, opts, a_idx|None, why) — a_idx None => opts[0] योग्य, फेरायचे
    return t

pools = {k: [] for k in ['itihas', 'rajyaghatana', 'vidnyan', 'arthashastra', 'bhugol', 'ganit', 'buddhimatta', 'ca', 'static']}
for q, o, w in it: pools['itihas'].append(('itihas', q, o, None, w))
for q, o, w in rj: pools['rajyaghatana'].append(('rajyaghatana', q, o, None, w))
for q, o, w in vd: pools['vidnyan'].append(('vidnyan', q, o, None, w))
for q, o, w in ar: pools['arthashastra'].append(('arthashastra', q, o, None, w))
for q, o, w in bh: pools['bhugol'].append(('bhugol', q, o, None, w))
for s, q, o, w in X:
    key = {'samanya': 'static', 'itihas': 'itihas', 'vidnyan': 'vidnyan', 'arthashastra': 'arthashastra'}[s]
    pools[key].append((s, q, o, None, w))
for s, q, o, ans, w in G: pools[s].append((s, q, [ans] + [x for x in o if x != ans], None, w))
for t in ca:
    if len(t) == 5 and t[1] == 'F': pools['ca'].append(('samanya', t[0], t[2], t[3], t[4], 'keep'))
    else: pools['ca'].append(('samanya', t[0], t[1], None, t[2]))

NEW = {'itihas': 9, 'rajyaghatana': 11, 'vidnyan': 12, 'arthashastra': 11, 'bhugol': 4, 'ganit': 8, 'buddhimatta': 8, 'ca': 18, 'static': 2}
for k, n in NEW.items():
    assert len(pools[k]) == 5 * n, (k, len(pools[k]), 5 * n)

# सर्व नवीन प्रश्न एकमेकांपासून वेगळे?
allq = [p[1] for k in pools for p in pools[k]]
assert len(allq) == len(set(allq)), 'duplicate new question'

# ---------- मागील पेपरमधील प्रश्न (आयोगाची उत्तरतालिका) ----------
PYQ_SRC = {'grc2018-pre': 'गट-क पूर्व 2018', 'grc2021-pre': 'गट-क पूर्व 2021', 'grc2022-pre': 'गट-क पूर्व 2022', 'grc2024-pre': 'गट-क पूर्व 2024',
           'grbc2023-pre': 'गट-ब व क संयुक्त पूर्व 2023', 'grb2017-pre': 'गट-ब पूर्व 2017', 'grb2018-pre': 'गट-ब पूर्व 2018', 'grb2019-pre': 'गट-ब पूर्व 2019',
           'grb2020-pre': 'गट-ब पूर्व 2020', 'grb2021-pre': 'गट-ब पूर्व 2021', 'grb2022-pre': 'गट-ब पूर्व 2022', 'grb2024-pre': 'गट-ब पूर्व 2024',
           'grb2025-pre': 'गट-ब पूर्व 2025', 'grb2026-pre': 'गट-ब पूर्व 2026'}
used = set()
for f in ['sambhav-grc-2027-1', 'sambhav-grb-2027-1']:
    for x in json.load(open(os.path.join(PYQ, f + '.json')))['q']: used.add(x['q'])
sys.path.insert(0, HERE)
from pyq_pick import PICK, FIX
def fx(t):
    for a_, b_ in FIX: t = t.replace(a_, b_)
    return t
_c = {}
def getq(i):
    f, n = i.split(':')
    if f not in _c:
        _c[f] = ({str(x['n']): x for x in json.load(open(os.path.join(PYQ, f + '.json')))['q']}, json.load(open(os.path.join(PYQ, f + '.ex.json'))))
    x, e = _c[f][0][n], _c[f][1][n]
    assert x['q'] not in used, i
    return {'q': fx(x['q']), 'o': [fx(o) for o in x['o']], 'a': x['a'], 'src': PYQ_SRC[f], 'why': e['why'], 'on': e.get('o') or ['', '', '', '']}
PQ = {'itihas': 4, 'rajyaghatana': 3, 'vidnyan': 3, 'arthashastra': 2, 'bhugol': 3, 'math': 2}
pyq_pick = {}
for k, lst in PICK.items():
    items = []
    for it in lst:
        s_, i_ = it if isinstance(it, tuple) else (k, it)
        d = getq(i_); d['s'] = s_; items.append(d)
    assert len(items) == 5 * PQ[k], (k, len(items))
    pyq_pick[k] = items
# मागील पेपरमधील प्रश्न आपल्या नवीन प्रश्नांशी जुळू नयेत
for k in pyq_pick:
    for p in pyq_pick[k]: assert p['q'] not in allq

# ---------- पेपर बांधणी ----------
LBL = ['१', '२', '३', '४', '५', '६']
META_NOTE = ("हा मागील गट-क व गट-ब पूर्व पेपरच्या (2017–2026) विश्लेषणावरून तयार केलेला सराव पेपर आहे — आयोगाचा पेपर नाही; यातील प्रश्न परीक्षेत येतीलच अशी हमी नाही. "
             "विषयांचा वाटा \"विषयवार अंदाज\" प्रमाणे: गणित-बुद्धिमत्ता 18, चालू घडामोडी 18, विज्ञान 15, राज्यघटना 14, इतिहास 13, अर्थव्यवस्था 13, भूगोल 7, इतर 2. "
             "१७ प्रश्न मागील MPSC पेपरमधील (उत्तरे आयोगाच्या उत्तरतालिकेनुसार), ८३ नवीन. चालू घडामोडी जानेवारी–डिसेंबर 2026.")
out_meta = []
posr = random.Random(7)
for p in range(5):
    num = p + 2
    items = []
    for k, n in NEW.items():
        for t in pools[k][p * n:(p + 1) * n]:
            s, q, o, a, w = t[:5]
            keep = len(t) > 5
            items.append({'s': s, 'q': q, 'o': list(o), 'a': a if a is not None else 0, 'why': w, 'keep': keep, 'shuffle': a is None, 'on': ['', '', '', '']})
    for k, n in PQ.items():
        for x in pyq_pick[k][p * n:(p + 1) * n]:
            items.append({'s': x['s'], 'q': x['q'], 'o': list(x['o']), 'a': x['a'], 'why': x['why'], 'keep': True, 'shuffle': False, 'on': x['on'],
                          'bg': f'हा प्रश्न MPSC च्या "{x["src"]}" या पेपरमध्ये विचारला होता (उत्तर आयोगाच्या उत्तरतालिकेनुसार). याच घटकावरचे प्रश्न वारंवार येतात.'})
    assert len(items) == 100
    # योग्य उत्तराची जागा समतोल ठेवा (नवीन, फेरता येणाऱ्या प्रश्नांसाठी)
    targets = [i % 4 for i in range(sum(1 for x in items if x['shuffle']))]
    posr.shuffle(targets)
    ti = 0
    for x in items:
        if not x['shuffle']: continue
        correct, wrong = x['o'][0], x['o'][1:]
        posr.shuffle(wrong)
        t = targets[ti]; ti += 1
        x['o'] = wrong[:t] + [correct] + wrong[t:]
        x['a'] = t
    order = random.Random(1000 + num)
    order.shuffle(items)
    qs, ex = [], {}
    for n, x in enumerate(items, 1):
        qs.append({'s': x['s'], 'q': x['q'], 'o': x['o'], 'a': x['a'], 'n': n})
        e = {'why': x['why'], 'o': x['on'] if not x['shuffle'] else ['', '', '', '']}
        if x.get('bg'): e['bg'] = x['bg']
        ex[str(n)] = e
    pid = f'sambhav-grc-2027-{num}'
    meta = {'id': pid, 'title': f'अंदाज-पेपर {LBL[num - 1]} — गट-क संयुक्त पूर्व परीक्षा', 'short': f'अंदाज-पेपर {LBL[num - 1]} • गट-क पूर्व',
            'exams': ['mpscb'], 'date': '2026-12-09', 'mins': 60, 'neg': 0.25, 'note': META_NOTE, 'model': True, 'langs': ['mr']}
    json.dump({**meta, 'q': qs}, open(os.path.join(PYQ, pid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(ex, open(os.path.join(PYQ, pid + '.ex.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    out_meta.append({**{k: meta[k] for k in ['id', 'title', 'short', 'exams', 'date', 'mins', 'neg', 'note', 'model']}, 'chip': 'grc:pre', 'langs': ['mr'], 'count': 100,
                     'file': f'pyq/{pid}.json', 'pdf': f'pyq/{pid}.pdf', 'pdfKey': f'pyq/{pid}-key.pdf'})
    from collections import Counter
    print(pid, Counter(q['s'] for q in qs), Counter(q['a'] for q in qs))

mp = os.path.join(PYQ, 'model.json')
model = [m for m in json.load(open(mp)) if not m['id'].startswith('sambhav-grc-2027-') or m['id'].endswith('-1')]
model += out_meta
json.dump(model, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('model.json:', len(model))
