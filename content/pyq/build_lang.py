"""Build a language paper (Marathi Q1-50, English Q51-100) from hand-cleaned Q-lists.
usage: python3 build_lang.py <id> <keyname> <date> <title> <short> <exams,comma> <setidx>
reads content/pyq/hand/<id>_*.py (each defines Q=[(n,text,[4 opts])])"""
import sys, json, glob, importlib.util, os
pid, kname, date, title, short, exams, setidx = sys.argv[1:8]
setidx = int(setidx)
here = os.path.dirname(os.path.abspath(__file__))
Q = []
for f in sorted(glob.glob(f'{here}/hand/{pid}_*.py')):
    s = importlib.util.spec_from_file_location('m', f); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); Q += m.Q
keys = json.load(open(f'{here}/pre_keys.json'))[kname]
out, cancelled, missing = [], [], []
for n, t, o in sorted(Q):
    k = keys.get(str(n))
    if not k or k[setidx] in ('', None): missing.append(n); continue
    if k[setidx] == '#': cancelled.append(n); continue
    assert len(o) == 4, n
    out.append({'n': n, 's': 'marathi' if n <= 50 else 'english', 'q': t, 'o': o, 'a': int(k[setidx]) - 1})
nums = {x[0] for x in Q}
gap = [n for n in range(1, 101) if n not in nums]
note = 'स्रोत: MPSC प्रश्नपत्रिका (संच A) व आयोगाची अंतिम उत्तरतालिका. स्कॅनवरून प्रश्न हाताने तपासून टाईप केले — तपासणी सुरू.'
if cancelled: note += f' रद्द प्रश्न {", ".join(map(str,cancelled))} वगळले.'
if gap or missing: note += f' अस्पष्ट {len(gap)+len(missing)} प्रश्न सध्या वगळले.'
meta = {'id': pid, 'title': title, 'short': short, 'exams': exams.split(','), 'date': date, 'mins': 60, 'neg': 0.25, 'note': note, 'draft': True}
json.dump({**meta, 'q': out}, open(f'{here}/../../public/pyq/{pid}.json', 'w'), ensure_ascii=False, indent=1)
ip = f'{here}/../../public/pyq/index.json'; idx = json.load(open(ip))
lst = idx if isinstance(idx, list) else idx['papers']
lst[:] = [p for p in lst if p['id'] != pid]
lst.append({**meta, 'count': len(out), 'file': f'pyq/{pid}.json'})
json.dump(idx, open(ip, 'w'), ensure_ascii=False, indent=1)
print(pid, len(out), 'cancelled', cancelled, 'missing', missing, 'gap', gap)
