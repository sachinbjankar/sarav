import json,math,re,sys
sys.path.insert(0,'.');from places import P;from facts import RF
m=json.load(open('maps.json'))
SMALL={'Andaman and Nicobar Islands','Puducherry','Dadra and Nagar Haveli and Daman and Diu','Mumbai','Tripura'}
for k,t in (('india',45),('mh',40)):
    v=m[k];rv=[]
    for r in v['rivers']:
        if r['id']=='Luhit': continue
        if r['id']=='Dihang':
            b=[x for x in v['rivers'] if x['id']=='Brahmaputra']
            if b: b[0]['d']+=r['d']; continue
            r['id']='Brahmaputra';r['n']='ब्रह्मपुत्रा'
        r['f']=RF.get(r['id'],''); rv.append(r)
    v['rivers']=rv
    lon0,lat0,lon1,lat1=v['bbox'];c=math.cos(math.radians((lat0+lat1)/2))
    v['km']=round((lon1-lon0)*c*111.32/v['w'],4)
    for r in v['regions']:
        nums=list(map(int,re.findall(r'-?\d+',r['d'])));xs=nums[0::2];ys=nums[1::2]
        if (max(xs)-min(xs)<t and max(ys)-min(ys)<t) or r['id'] in SMALL: r['s']=1
v=m['mh'];lon0,lat0,lon1,lat1=v['bbox'];c=math.cos(math.radians((lat0+lat1)/2));k=v['w']/((lon1-lon0)*c)
v['places']=[{'c':cat,'n':n,'x':round((lo-lon0)*c*k),'y':round((lat1-la)*k),'f':f} for cat,n,la,lo,d,f in P]
for k2 in ('india','mh'): m[k2].pop('bbox')
m['sn']=json.load(open('names.json'))['states']
json.dump(m,open('/home/claude/sarav/public/naksha.json','w'),ensure_ascii=False,separators=(',',':'))
print('ok',len(json.dumps(m,ensure_ascii=False)))
