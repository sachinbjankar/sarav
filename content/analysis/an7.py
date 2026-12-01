"""Premium forecast from hand-classified topics (recent papers)."""
import json, re, collections, sys
sys.path.insert(0, '/home/claude/analysis')
from an6 import COMP, B  # noqa
from an import MA, FMT  # noqa
C = collections.Counter
R = '/home/claude/sarav/public/pyq/'
idx = {p['id']: p for p in json.load(open(R + 'index.json'))}
keys = json.load(open('/home/claude/analysis/rel_keys.json'))
man = json.load(open('/home/claude/analysis/manual.json'))
NAME = {'M': 'गणित व बुद्धिमत्ता', 'P': 'राज्यघटना व पंचायत राज', 'G': 'भूगोल', 'E': 'अर्थव्यवस्था', 'H': 'इतिहास व समाजसुधारक',
        'S': 'सामान्य विज्ञान', 'T': 'संगणक व तंत्रज्ञान', 'V': 'पर्यावरण', 'C': 'चालू घडामोडी', 'L': 'कायदे (RTI, लोकसेवा हक्क)',
        'K': 'इतर सामान्य ज्ञान', 'R': 'मराठी'}
TAXK = {'P': 'राज्यघटना व राज्यव्यवस्था', 'G': 'भूगोल', 'E': 'अर्थव्यवस्था', 'H': 'इतिहास', 'S': 'विज्ञान व आरोग्य', 'C': 'चालू घडामोडी', 'L': 'कायदे व प्रशासन'}
qcache = {}
def q_of(pid, n):
    if pid not in qcache:
        qcache[pid] = {x['n']: x for x in json.load(open(R + pid + '.json'))['q']}
    return qcache[pid][n]

def subtopic(code, q):
    txt = ' '.join([q['q'], ' '.join(q['o']), q.get('qe') or '', ' '.join(q.get('oe') or [])])
    if code == 'M':
        t = (q.get('qe') or '') + ' ' + q['q']
        for n, r in MA:
            if re.search(r, t, re.I): return n
        return 'इतर'
    if code not in TAXK: return ''
    best, bs = 'इतर', 0
    for st, rx in COMP[TAXK[code]]:
        if code == 'S' and st in ('अंतराळ, संगणक व तंत्रज्ञान', 'पर्यावरण'): continue
        m = len(set(x.group(0).lower() for x in rx.finditer(txt)))
        if st.startswith('इतर') or st == 'शासकीय योजना व कल्याण कार्यक्रम': m *= 0.5
        if m > bs: best, bs = st, m
    return best

rows = []
for i, (pid, n) in enumerate(keys):
    q = q_of(pid, n); code = man[str(i)]
    rows.append({'pid': pid, 'n': n, 'code': code, 'sub': subtopic(code, q), 'q': q['q'],
                 'fmt': [f for f, rx in FMT if re.search(rx, (q.get('qe') or '') + ' ' + q['q'], re.I)]})
json.dump(rows, open('/home/claude/analysis/rows_final.json', 'w'), ensure_ascii=False)

def track(tid, title, pids, note):
    pids = sorted(pids, key=lambda p: idx[p]['date'])
    n = len(pids)
    rs = [r for r in rows if r['pid'] in pids]
    byp = {p: [r for r in rs if r['pid'] == p] for p in pids}
    w = {p: 0.6 ** (n - 1 - i) for i, p in enumerate(pids)}
    W = sum(w.values())
    rec = pids[-3:]; old = pids[:-3] or pids
    subj = []
    for code, _ in C(r['code'] for r in rs).most_common():
        sh = {p: 100 * sum(r['code'] == code for r in byp[p]) / len(byp[p]) for p in pids}
        recent = [sh[p] for p in rec]
        exp = min(max(sum(w[p] * sh[p] for p in pids) / W, min(recent) - 1), max(recent) + 1)
        o = sum(sh[p] for p in old) / len(old); rn = sum(recent) / len(recent)
        trend = 'up' if rn - o >= 2 else 'down' if o - rn >= 2 else 'flat'
        subs = []
        for s, _ in C(r['sub'] for r in rs if r['code'] == code).most_common():
            if s in ('', 'इतर'): continue
            have = sum(1 for p in pids if any(r['code'] == code and r['sub'] == s for r in byp[p]))
            avg = sum(100 * sum(r['code'] == code and r['sub'] == s for r in byp[p]) / len(byp[p]) for p in pids) / n
            subs.append({'t': s, 'prob': round(100 * have / n), 'have': have, 'avg': round(avg, 1)})
        subs.sort(key=lambda x: (-x['prob'], -x['avg']))
        subj.append({'c': code, 't': NAME[code], 'exp': round(exp, 1), 'lo': round(min(recent)), 'hi': round(max(recent)),
                     'old': round(o, 1), 'rec': round(rn, 1), 'trend': trend, 'every': sum(1 for p in pids if sh[p] > 0),
                     'series': [round(sh[p]) for p in pids], 'subs': subs[:7]})
    tot = sum(s['exp'] for s in subj)
    for s in subj: s['q'] = round(s['exp'] * 100 / tot)
    # fix rounding to 100
    diff = 100 - sum(s['q'] for s in subj)
    subj.sort(key=lambda s: -s['exp']); subj[0]['q'] += diff
    fm = C(f for r in rs for f in r['fmt'])
    return {'id': tid, 'title': title, 'note': note, 'papers': n, 'qs': len(rs),
            'list': [{'s': idx[p]['short'], 'y': idx[p]['date'][:4]} for p in pids],
            'subj': subj, 'fmt': [{'t': k, 'pct': round(100 * v / len(rs), 1)} for k, v in fm.most_common()]}

allp = {k[0] for k in keys}
pre_b = [p for p in allp if 'पूर्व' in idx[p]['title'] and (p.startswith('grb') and not p.startswith('grbc') or p.startswith('grbc'))]
pre_c = [p for p in allp if 'पूर्व' in idx[p]['title'] and (p.startswith('grc') or p.startswith('esi') or p.startswith('grbc'))]
T = [
 track('grb-pre', 'गट-ब संयुक्त पूर्व परीक्षा', pre_b, '2017 पासूनचे सर्व गट-ब पूर्व पेपर (2023 चा संयुक्त पेपर सह)'),
 track('grc-pre', 'गट-क संयुक्त पूर्व परीक्षा', pre_c, '2017 पासूनचे गट-क पूर्व पेपर (दुय्यम निरीक्षक 2017 व 2023 चा संयुक्त पेपर सह)'),
 track('grb-m2', 'गट-ब मुख्य परीक्षा — पेपर 2', [p for p in allp if re.fullmatch(r'grb20\d\dm2', p)], '2023 पासूनचा नवा संयुक्त पेपर 2 (PSI/STI/ASO सर्वांसाठी एकच)'),
 track('grc-m2', 'गट-क मुख्य परीक्षा — पेपर 2', [p for p in allp if re.fullmatch(r'grc20\d\dm2', p)], '2023 पासूनचा नवा संयुक्त पेपर 2'),
]
for t in T:
    print('\n==', t['id'], t['papers'], 'papers', t['qs'], [x['y'] for x in t['list']])
    for s in t['subj']:
        print(f"  {s['t']:24s} q≈{s['q']:3d} exp {s['exp']:5.1f} [{s['lo']}-{s['hi']}] {s['trend']:5s} {s['series']}")
        for x in s['subs'][:4]: print(f"        {x['t']:34s} {x['have']}/{t['papers']}  avg {x['avg']}")
json.dump({'tracks': T}, open('/home/claude/analysis/forecast.json', 'w'), ensure_ascii=False)
