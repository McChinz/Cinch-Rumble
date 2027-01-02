import json,base64,numpy as np
from collections import Counter
s=open('/home/claude/cinch-rumble/app/src/main/assets/js/models.js').read();s=s[s.index('const MODEL=')+12:].rstrip().rstrip(';');M=json.loads(s)
for w in'fm':
    E={}
    for k in('body','footF','footA','handO','head'):
        if k not in M[w]:continue
        m=M[w][k];q=np.frombuffer(base64.b64decode(m['p']['d']),'<u2').reshape(-1,3).astype(int);I=np.frombuffer(base64.b64decode(m['i']),'<u4').reshape(-1,3)
        key=[tuple(a) for a in q];c=Counter()
        for t in I:
            for j in range(3):a,b=key[t[j]],key[t[(j+1)%3]];c[(a,b) if a<b else (b,a)]+=1
        E[k]={e for e,n in c.items() if n%2};ys=[round(-.1+e[0][1]*2/65535,2) for e in E[k]];print(w,k,len(E[k]),dict(sorted(Counter(ys).items())))
    for k in E:
        if k!='body':print(w,k,'unmatched against body',len([e for e in E[k] if e not in E['body']]))
# the ring where head and body meet must not move with the face
for w in'fm':
    m=M[w]['head'];q=np.frombuffer(base64.b64decode(m['p']['d']),'<u2').reshape(-1,3).astype(int);B=M[w]['body'];qb=set(map(tuple,np.frombuffer(base64.b64decode(B['p']['d']),'<u2').reshape(-1,3).astype(int)));r=[i for i,k in enumerate(map(tuple,q)) if k in qb];mo=M[w]['morph'];D=np.frombuffer(base64.b64decode(mo['d']),'<i2').reshape(mo['c'],mo['n'],3)*mo['s']/32767;print(w,'join points',len(r),'max move mm per channel',(np.abs(D[:,r]).max((1,2))*1000).round(3))
