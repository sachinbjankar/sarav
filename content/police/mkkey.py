import json, sys
# usage: mkkey.py name set "src" col1 col2 col3 col4   (each col = 25 answers, space-sep; अबकड or ABCD; '#' for bonus)
name, st, src = sys.argv[1:4]
m = {'अ': 'A', 'ब': 'B', 'क': 'C', 'ड': 'D', '--': '#', '#': '#'}
key = []
for c in sys.argv[4:8]:
    t = c.split(); assert len(t) == 25, (len(t), c)
    key += [m.get(x, x.upper()) for x in t]
assert len(key) == 100
json.dump({name: {'set': st, 'src': src, 'key': key}}, open(f'keys/{name}.json', 'w'), ensure_ascii=False)
print(name, ''.join(k if len(k) == 1 else '?' for k in key))
