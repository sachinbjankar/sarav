"""मागील पेपर दुरुस्ती + स्पष्टीकरणे लावा.
python3 content/pyq/fix/apply.py content/pyq/fix/<paper>.py
पॅच फाइलमध्ये: PID = 'police2026-parbhani'; FIX = { n: dict(q=..., o=[...], drop=True, why=..., bg=..., oo=[...]) }
 q/o — OCR मधील चुका दुरुस्त (उत्तराचा क्रम बदलत नाही; उत्तर अधिकृत उत्तरतालिकेनुसारच)
 drop — प्रश्न/पर्याय स्कॅनमधून दुरुस्त करता येत नाहीत → पेपरमधून काढा
 why/bg/oo — स्पष्टीकरण (<id>.ex.json मध्ये {why,bg,o})
"""
import json, os, runpy, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
P = os.path.join(ROOT, 'public', 'pyq')
g = runpy.run_path(sys.argv[1]); pid = g['PID']; FIX = g['FIX']
suf = '-v2' if os.path.exists(os.path.join(P, pid + '-v2.json')) else ''
pf = os.path.join(P, pid + suf + '.json'); d = json.load(open(pf, encoding='utf-8'))
exf = os.path.join(P, pid + suf + '.ex.json'); ex = json.load(open(exf, encoding='utf-8')) if os.path.exists(exf) else {}
byn = {q['n']: q for q in d['q']}
drop = set(); nx = 0
for n, f in FIX.items():
    q = byn.get(n)
    if not q: print('missing', n); continue
    if f.get('drop'): drop.add(n); ex.pop(str(n), None); continue
    if 'q' in f: q['q'] = f['q']
    if 'o' in f: assert len(f['o']) == len(q['o']); q['o'] = f['o']
    if 's' in f: q['s'] = f['s']
    if f.get('why'):
        ex[str(n)] = {'why': f['why'], 'bg': f.get('bg', ''), 'o': f.get('oo', ['', '', '', ''])}; nx += 1
d['q'] = [q for q in d['q'] if q['n'] not in drop]
json.dump(d, open(pf, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(ex, open(exf, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
ix = os.path.join(P, 'index.json'); I = json.load(open(ix, encoding='utf-8'))
for p in I:
    if p['id'] == pid: p['count'] = len(d['q'])
json.dump(I, open(ix, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(pid, 'questions', len(d['q']), 'dropped', len(drop), 'explained', len(ex), f'(+{nx})')
