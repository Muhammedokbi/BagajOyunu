"""Dış kabuk + camlar + kabin ve bagaj astarı + ayrılan kapak ve kapı. Çıktı: govde.pkl (grup -> ağ)"""
import numpy as np, pickle, time, sys
from ag import *; from cam import *; from alan import aB,aR,aG,yakin
T0=time.time(); say=lambda *a: print(f'{time.time()-T0:5.1f}',*a,flush=True)
EK=['ic_tavan','ic_plastik','ic_deri','ic_hali','bagaj_hali','fitil','kapak_ici']; MAL=AD+EK; no=MAL.index
B,R=parca('Body'),parca('Roof'); uB,uR=Uzak(B,.012),Uzak(R,.012); sB,sR=yakin(aB,uB),yakin(aR,uR); say('uzaklık alanları',len(uB.p),len(uR.p))
sU=lambda p:np.minimum(aB(p),aR(p))
G={}
# ---- bagaj kapağı bölgesi: (x, s) düzleminde, s kaputun önünden arkaya ve aşağı akar
kap=[(.785,.035),(.735,.12),(.66,.205),(.57,.262),(.42,.312),(.2,.338),(0,.346)]; yan=[(.68,.68),(.655,.80),(.642,.90),(.60,1.09),(.585,1.14),(.55,1.17),(.50,1.182),(0,1.182)]; yar=kap[::-1]+yan; pol=yar+[(-x,s) for x,s in yar[::-1]]; polK=cokgen(pol)
sk=lambda p:(-1.9-p[...,2])+np.maximum(0,1.02-p[...,1])
def fKapak(p,pay=0): d=polK(p[...,0],sk(p))+pay; return np.maximum(np.maximum(d,np.minimum(.9-p[...,1],p[...,2]+2.5)),np.where(p[...,1]>.6,-1,1)*.2)
def fKapakAstar(p,pay=0): return np.maximum(fKapak(p,pay),np.abs(aB(p))-.085)
# ---- sürücü kapısı: yandan çokgen (z,y)
KAPI=[(.603,.905),(.632,.75),(.655,.55),(.652,.36),(.636,.235),(-.452,.225),(-.474,.45),(-.482,.70),(-.476,.97),(-.474,1.385),(-.2,1.374),(-.1,1.345),(0,1.294),(.1,1.236),(.2,1.176),(.3,1.112),(.42,1.034),(.52,.972)]; polD=cokgen(KAPI); fKapi=lambda p,pay=0:np.maximum(polD(p[...,2],p[...,1])+pay,.5-p[...,0])
# ---- dış kabuk
b=kes(B,lambda p:sR(p)+.004)[1]; r=kes(R,lambda p:sB(p)+.004)[1]; r=kes(r,lambda p:camda(p,.010),.045)[1]; say('kabuk',len(b['P']),len(r['P']))
kabuk=topla(b,r); kapak,kabuk=kes(kabuk,fKapak,.03); kapi,kabuk=kes(kabuk,fKapi,.035); say('kapak',len(kapak['P']),'kapı',len(kapi['P']))
# ---- pencere çerçeveleri: siyah plakaların cam altında kalan ortası çıkar
cer=kes(topla(parca('Windows',yalniz=[0,7,9,19])),lambda p:camda(p,.014),.05)[1]; dig=parca('Windows',haric=[0,7,9,19,3,4,5,6],mal=[q for q in AD if q!='Smoked glass'])
sol=lambda a:sec(a,a['P'][...,0].mean(1)>0); sag=lambda a:sec(a,a['P'][...,0].mean(1)<=0); cc=topla(cer,dig); kc,cs=kes(cc,fKapi,.045); say('çerçeve',len(cc['P']),'kapıda',len(kc['P']))
G['govde']=[kabuk,cs]; G['kapak']=[kapak]; G['kapi']=[kc,kapi]
# ---- öbür dış parçalar
D=parca('Details'); dk,ds=[],[]
P,T=Z['Details|p'],Z['Details|t']; c,l=bilesen(T,len(P))
for i in np.unique(l):
    a=parca('Details',yalniz=[i]); m=a['P'].reshape(-1,3).mean(0); (dk if (m[0]>0 and -.42<m[2]<.6) else ds).append(a)
G['kapi']+=dk; G['govde']+=ds
for k in ('Body_Seams','Brake_Calipers','Diffuser','Front_Bumper','Grille','Headlamps','Hood','SideSkirts','Splitter','DRL','Widebody_F','Widebody_R'): G['govde'].append(parca(k))
G['govde'].append(parca('Rear_Bumper',haric=[3,4,5,6,7,8,9])); lamba=[parca('Taillamp_Panel',haric=[20,40,23,43]),parca('Rear_LED'),parca('Spoiler')]; G['govde'].append(parca('Taillamp_Panel',yalniz=[20,40,23,43]))
for a in lamba: i,d=kes(a,fKapak,.03); G['kapak'].append(i); G['govde'].append(d)
w=parca('Wheel_FL'); q=w['P'].reshape(-1,3); mer=(q.min(0)+q.max(0))/2; mer[1]=.35; w['P']=w['P']-mer; G['teker']=[w]; say('teker merkezi',mer.round(3))
# ---- camlar
for ad,c in CAM.items(): a=c['yuz']; a['M'][:]=no('Smoked glass'); G['cam_'+ad]=[a]
# ---- kabin astarı
def kabinA(x,y,z):
    p=np.stack([x,y,z],-1); s=sU(p); d=aG(p); t=.016+(.046-.016)*yumusak(.014,.085,d); t=t+(.115-t)*yumusak(.955,.90,y)*yumusak(.5,.62,np.abs(x)); f=s+t
    arka=smin(-1.30-z,.985-y,.03); return smax(smax(smax(f,.335-y,.03),z-.80,.03),arka,.03)
a=yuzey(kabinA,(-.98,.29,-2.12),(.98,1.47,.9),.0135,26000,no('ic_plastik'),icten=True,parca=24); say('kabin astarı',len(a['P'])); a=kes(a,lambda p:camda(p,-.001,None,.062),.03)[1]
m=a['P'].mean(1); n=a['N'].mean(1); a['M'][:]=np.where((n[:,1]<-.55)&(m[:,1]>1.2),no('ic_tavan'),np.where((n[:,1]>.6)&(m[:,1]<.42),no('ic_hali'),np.where((m[:,1]>1.0),no('ic_tavan'),no('ic_plastik')))); ki,ks=kes(a,lambda p:fKapi(p,.012),.03); G['ic']=[ks]; G['kapi_ic']=[ki]; say('astar kapıda',len(ki['P']))
# ---- bagaj çukuru
def bagajA(x,y,z):
    p=np.stack([x,y,z],-1); f=aB(p)+.034; yuva=np.maximum(np.hypot(y-.35,z+1.795)-.425,.70-np.abs(x)); return smax(smax(smax(smax(f,.433-y,.03),z+1.36,.03),smin(y-.955,z+2.1,.02),.02),-yuva,.03)
a=yuzey(bagajA,(-.97,.40,-2.76),(.97,1.06,-1.3),.0125,15000,no('bagaj_hali'),icten=True,parca=24); say('bagaj astarı',len(a['P'])); i,d=kes(a,lambda p:fKapakAstar(p,.018),.03); i['M'][:]=no('kapak_ici'); G['kapak_ic']=[i]; G['bagaj']=[d]; say('kapak içi',len(i['P']),'çukur',len(d['P']))
# ---- ağızlar: dış kesik ile astar kesiği arasına şerit, üstüne fitil
def agiz(dis,ic,f,mal,ters=False,ara=.2):
    q,E=sinir(dis); L=[]
    for l,k in zincir(q,E):
        m=np.abs(f(l))<.006
        if m.sum()>8: L.append((l[m] if not m.all() else l,k and m.all()))
    if not L: return bos(),[]
    qi,Ei=sinir(ic); kenar=qi[np.unique(Ei)]; kenar=kenar[np.abs(f(kenar))<.03]; t=cKDTree(kenar); P=[]
    for l,k in L:
        d,i=t.query(l); h=kenar[i]; ok=d<ara; n=len(l)
        for j in range(n if k else n-1):
            u=(j+1)%n
            if ok[j] and ok[u] and np.linalg.norm(l[j]-l[u])<.15: P+=[[l[j],l[u],h[u]],[l[j],h[u],h[j]]]
    P=np.array(P); a=ag(P,np.zeros_like(P),np.full(len(P),mal)); ok=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)>1e-9; a=sec(a,ok); a['N']=np.repeat(yuzN(a)[:,None],3,1); return a,L
s1,L1=agiz(kapak,G['kapak_ic'][0],fKapak,no('Graphite ABS')); s2,_=agiz(kes(b,fKapak,.03)[1],G['bagaj'][0],fKapak,no('Graphite ABS')); G['kapak'].append(s1); G['govde'].append(s2); say('kapak ağzı',len(s1['P']),len(s2['P']))
s1,L2=agiz(topla(kapi),G['kapi_ic'][0],fKapi,no('Graphite ABS')); s2,_=agiz(topla(kabuk),G['ic'][0],fKapi,no('Graphite ABS')); G['kapi'].append(s1); G['govde'].append(s2); say('kapı ağzı',len(s1['P']),len(s2['P']))
G={k:topla(*v) for k,v in G.items()}; pickle.dump(dict(G=G,MAL=MAL,mer=mer,DIS=dict(govde=kabuk,kapak=kapak,kapi=kapi)),open(S+'govde.pkl','wb')); say({k:len(v['P']) for k,v in G.items()},'toplam',sum(len(v['P']) for v in G.values()))
