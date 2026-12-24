"""govde.pkl + ic.pkl -> oyunun okuyacağı tek dosya. python birlestir.py <çıktı.bin> [oran]"""
import numpy as np, pickle, json, sys
from ag import *; from yaz import *; from ic import *; import cam; from alan import aB,aR
import os; S=os.environ.get('ARABA_IS','./araba-is/'); d=pickle.load(open(S+'govde.pkl','rb')); I=pickle.load(open(S+'ic.pkl','rb')); mb={m['ad']:m for m in json.load(open(S+'parca.json'))}; G=d['G']; MAL=d['MAL']+IC; no=MAL.index; oran=float(sys.argv[2]) if len(sys.argv)>2 else 1
EK=dict(ic_tavan=[.040,.039,.040,.92,0],ic_plastik=[.017,.017,.018,.66,.0],ic_deri=[.02,.019,.019,.5,0],ic_hali=[.016,.015,.015,1,0],bagaj_hali=[.030,.028,.027,1,0],fitil=[.008,.008,.008,.55,0],kapak_ici=[.026,.025,.025,.95,0],ic_yumusak=[.0135,.0135,.0145,.58,0],ic_piyano=[.006,.006,.007,.16,.1],ic_celik=[.17,.175,.185,.4,.9],ic_kirmizi=[.42,.012,.012,.6,0],ic_deri2=[.0125,.0120,.0125,.43,0])
BOYA='Carbon Steel | metallic'; mal=[]
for a in MAL: q=EK[a] if a in EK else [*mb[a]['Base Color'][:3],mb[a]['Roughness'],mb[a]['Metallic']]; mal.append([a,*[round(float(v),4) for v in q],1 if a==BOYA else 0])
def tasi(a,dx=0,dy=0,dz=0,m=None,ayna=False):
    P=a['P'].copy(); N=a['N'].copy()
    if ayna: P[...,0]*=-1; N[...,0]*=-1; P=P[:,::-1]; N=N[:,::-1]
    return ag(P+np.array([dx,dy,dz]),N,np.full(len(P),no(m)) if m else a['M'])
kir=[boru(l,.0021,yan=4) for l in dikis()]; koltuk=[]
for s in (.35,-.35): koltuk+=[tasi(I['koltuk'],s,K,0,'ic_deri2')]+[tasi(k,s,K,0,'ic_kirmizi') for k in kir]
cita=[tasi(boru([(x,.781-.05*0,.507) for x in l],.0052,yan=6),0,K,0,'ic_celik') for l in (np.linspace(.155,.80,12),np.linspace(-.155,-.80,12))]; dik=[tasi(boru(yuzeye(torpido,[(x,.90,.52) for x in l]),.0017,yan=4),0,K,0,'ic_kirmizi') for l in (np.linspace(.585,.80,8),np.linspace(-.17,-.80,22))]
G['mobilya']=topla(*[tasi(I[k],0,K,0,IS) for k,IS in (('torpido','ic_yumusak'),('konsol','ic_yumusak'),('vites','ic_celik'),('kolon','ic_yumusak'),('arka','ic_deri2'))],*koltuk,*cita,*dik,tasi(izgaraAg(),0,K,0,'ic_yumusak'),tasi(I['kolcak'],0,K,0,'ic_yumusak',True),tasi(I['hoparlor'],0,K,0,'ic_celik',True))
G['kapi_ic']=topla(sadelestir(G['kapi_ic'],3000),tasi(I['kolcak'],0,K,0,'ic_yumusak'),tasi(I['hoparlor'],0,K,0,'ic_celik'))
G['direksiyon']=topla(tasi(I['direksiyon'],m='ic_deri2'),tasi(simgeAg(),m='ic_celik'),tasi(kulakAg(),m='ic_celik'),tasi(kirmiziAg(),m='ic_kirmizi'))
for k,h in dict(ic=13000,kapak_ic=2400,bagaj=6000).items(): G[k]=sadelestir(G[k],h)
# ışıklı parçalar kendi gruplarına ayrılır: gündüz farı, mercek, stop, sinyal
def ayir(kay,mals,ad,kos=None):
    a=G[kay]; m=np.isin(a['M'],[no(x) for x in mals])
    if kos is not None: m&=kos(a['P'].mean(1))
    G[ad]=topla(G.get(ad),sec(a,m)); G[kay]=sec(a,~m)
ayir('govde',['Daylight'],'gunduz'); ayir('govde',['Projector lens'],'mercek'); ayir('govde',['Racetrack red'],'stop'); ayir('kapak',['Racetrack red'],'stopK'); arkada=lambda c:c[:,2]<-2.4; ayir('govde',['Competition red'],'cubuk',arkada); ayir('kapak',['Competition red'],'cubukK',arkada); ayir('govde',['Sidemarker'],'sinyal',lambda c:(np.abs(c[:,0])>.55)&(c[:,1]>.30))
G['kaba']=yuzey(lambda x,y,z:np.minimum(aB(np.stack([x,y,z],-1)),aR(np.stack([x,y,z],-1)))+.014,(-1.05,.08,-2.85),(1.05,1.52,2.35),.045,3600,no(BOYA)) # yansıma ve gölge için
for k,h in dict(govde=3000,kapak=500,kapi=500).items(): # gölge kabuğu: camları ve bagajı açık, yüzeyin 1,2 cm içinde
    q=sadelestir(d['DIS'][k],h); q['P']=q['P']-q['N']*.012; G['golge_'+k]=q
if oran<1:
    for k in list(G):
        n=len(G[k]['P'])
        if n>600 and not k.startswith(('cam_','golge_','kaba')): G[k]=sadelestir(G[k],n*oran,agr=6)
G={k:v for k,v in G.items() if len(v['P'])}; print(yaz(sys.argv[1],G,mal),'toplam',sum(len(v['P']) for v in G.values()))
