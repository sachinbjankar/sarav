import json,sys
p,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
for q in json.load(open(f'/home/claude/sarav/public/pyq/talathi2019-{p}.json'))['q']:
    if a<=q['n']<=b:
        t=q['q'].replace('\n',' ')
        for x in ('Choose the option that has the correct spelling for the missing word in the given sentence:','Choose the correct form of the noun for the given sentence:','Choose the option that best expresses the meaning of the highlighted idiom/phrase:','Choose the ','for the given sentence:','to complete the given sentence:'): t=t.replace(x,'~' if x[-1]==':' else '')
        print(q['n'],t,'|',' / '.join(('*' if i==q['a'] else '')+o for i,o in enumerate(q['o'])))
