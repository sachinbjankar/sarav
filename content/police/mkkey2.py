import json, sys
# usage: mkkey2.py name set "src" "all 100 answers space-separated"
name, st, src, s = sys.argv[1:5]
m = {'अ': 'A', 'ब': 'B', 'क': 'C', 'ड': 'D', '--': '#', '-': '#', '*': '#'}
key = [m.get(x, x.upper()) for x in s.split()]
assert len(key) == 100, len(key)
json.dump({name: {'set': st, 'src': src, 'key': key}}, open(f'keys/{name}.json', 'w'), ensure_ascii=False)
print(name, ''.join(key))
