"""Ağ gruplarını sıkı ikili dosyaya yazar: konum int16, normal int8, malzeme numarası normalin 4. baytında."""
import numpy as np, json, struct
from ag import *
def kaynat(a):
    P,N,M=a['P'].reshape(-1,3),a['N'].reshape(-1,3),np.repeat(a['M'],3); k=np.concatenate([np.round(P/1.2e-4),np.round(N*40),M[:,None]],1).astype(np.int32); _,i,t=np.unique(k,axis=0,return_index=True,return_inverse=True); t=t.reshape(-1,3); s=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2]); t=t[s]
    # köşeleri kullanım sırasına diz: ekran kartı önbelleği ve sıkıştırma için
    u,ilk=np.unique(t.ravel(),return_index=True); sira=u[np.argsort(ilk)]; yeni=np.empty(len(i),int); yeni[sira]=np.arange(len(sira)); return P[i][sira],birim(N[i][sira]),M[i][sira],yeni[t]
def sadelestir(a,hedef,kaynak=None,agr=5):
    """üçgen sayısını indirir; normal ve malzeme en yakın özgün noktadan gelir, malzemeler ayrı ayrı sadeleşir"""
    out=[]; top=len(a['P'])
    for m in np.unique(a['M']):
        s=sec(a,a['M']==m); n=max(8,int(hedef*len(s['P'])/top))
        if len(s['P'])<=n: out.append(s); continue
        k=np.round(s['P'].reshape(-1,3)/1e-4).astype(np.int64); _,i,t=np.unique(k,axis=0,return_index=True,return_inverse=True); v=s['P'].reshape(-1,3)[i].astype(np.float32); t=t.reshape(-1,3).astype(np.int32); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]; v2,t2=fs.simplify(v,t,target_count=n,agg=agr); P=np.asarray(v2,float)[t2]; yn=birim(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0])); c=(P*.9+P.mean(1,keepdims=True)*.1).reshape(-1,3); op,on=ornekle(s,.012); T=cKDTree(op); d,j=T.query(c,k=6,workers=4); g=on[j]; u=(g*np.repeat(yn,3,0)[:,None]).sum(2); w=np.where(u>.25,1/(d+1e-4),0); N=birim((g*w[...,None]).sum(1)); b=w.sum(1)<=0; N[b]=np.repeat(yn,3,0)[b]; out.append(ag(P,N,np.full(len(P),m)))
    return topla(*out)
def yaz(dosya,G,mal):
    bas,ver,o={},[],0
    def ekle(b):
        nonlocal o; b=b+b'\0'*(-len(b)%4); ver.append(b); k=o; o+=len(b); return k
    for ad,a in G.items():
        if not len(a['P']): continue
        P,N,M,T=kaynat(a); lo,hi=P.min(0),P.max(0); ol=np.maximum((hi-lo)/65534,1e-9); q=(np.round((P-lo)/ol)-32767).astype('<i2'); n=np.concatenate([np.round(N*127).astype('i1'),M[:,None].astype('i1')],1); b32=len(P)>65535
        bas[ad]=dict(v=len(P),t=len(T)*3,lo=[round(float(x),6) for x in lo],ol=[float(x) for x in ol],p=ekle(np.concatenate([q,np.zeros((len(q),1),'<i2')],1).tobytes()),n=ekle(n.tobytes()),i=ekle(T.astype('<u4' if b32 else '<u2').tobytes()),b=4 if b32 else 2)
    j=json.dumps(dict(mal=mal,grup=bas),ensure_ascii=False,separators=(',',':')).encode(); j+=b' '*(-(len(j)+8)%4); open(dosya,'wb').write(b'APX1'+struct.pack('<I',len(j))+j+b''.join(ver)); return 8+len(j)+o,{k:(v['v'],v['t']//3) for k,v in bas.items()}
