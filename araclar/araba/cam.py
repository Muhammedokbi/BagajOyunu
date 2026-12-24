"""Cam yüzeylerini, sınır çokgenlerini ve cam bölgesi alanını çıkarır."""
import numpy as np, json
from ag import *
import os; S=os.environ.get('ARABA_IS','./araba-is/'); Z=np.load(S+'parca.npz'); MB=json.load(open(S+'parca.json')); AD=[m['ad'] for m in MB]
def parca(k, haric=(), yalniz=None, mal=None):
    P,T,N,M=Z[k+'|p'],Z[k+'|t'],Z[k+'|n'],Z[k+'|m']; c,l=bilesen(T,len(P)); m=np.ones(len(T),bool)
    if yalniz is not None: m=np.isin(l,yalniz)
    if len(haric): m&=~np.isin(l,haric)
    if mal is not None: m&=np.isin(M,[AD.index(q) for q in mal])
    return ag(P[T[m]],N[m],M[m])
def kare(yon,yuk): n=birim(np.array(yon,float)); v=birim(np.array(yuk,float)-n*(np.array(yuk,float)@n)); return n,np.cross(v,n),v
CAM={}
for ad,no,yon in (('on',1,(0,.86,.5)),('arka',8,(0,.88,-.47)),('solOn',10,(1,.25,0)),('solArka',11,(1,.25,0)),('solKelebek',12,(1,.25,0)),('sagOn',20,(-1,.25,0)),('sagArka',21,(-1,.25,0)),('sagKelebek',22,(-1,.25,0))):
    a=parca('Windows',yalniz=[no]); n,u,v=kare(yon,(0,1,0)); d=(yuzN(a)*n).sum(1); y=sec(a,d>.35); q,E=sinir(y); z=max(zincir(q,E),key=lambda s:len(s[0])); yan=ad not in('on','arka')
    g=(lambda p:(p[...,2],p[...,1])) if yan else (lambda p,u=u,v=v:(p@u,p@v)); L=z[0]; cu,cv=g(L); CAM[ad]=dict(yuz=y,sinir=L,cok=np.stack([cu,cv],1),g=g,f=cokgen(np.stack([cu,cv],1)),t=cKDTree(ornekle(y,.012)[0]),n=n,u=u,v=v,isaret=0 if not yan else np.sign(yon[0]))
def camda(p,pay=0.0,hangi=None,der=.17):
    """cam bölgesi: içeride eksi; pay>0 bölgeyi küçültür"""
    p=np.asarray(p,float); s=p.shape[:-1]; q=p.reshape(-1,3); out=np.full(len(q),9.)
    for ad in hangi or CAM:
        c=CAM[ad]; f=c['f'](*c['g'](q))+pay; y=np.flatnonzero((f<.12)&((q[:,0]*c['isaret']>0)|(c['isaret']==0)))
        if not len(y): continue
        d,_=c['t'].query(q[y],workers=4,distance_upper_bound=.4); out[y]=np.minimum(out[y],np.maximum(f[y],np.minimum(d,.4)-der))
    return out.reshape(s)
if __name__=='__main__':
    for k,c in CAM.items(): print(k,'üçgen',len(c['yuz']['P']),'sınır',len(c['sinir']),'u',c['cok'][:,0].min().round(3),c['cok'][:,0].max().round(3),'v',c['cok'][:,1].min().round(3),c['cok'][:,1].max().round(3))
    on=CAM['on']['yuz']['P'].reshape(-1,3); m=np.abs(on[:,0])<.12; o=on[m]; A=np.stack([o[:,2],np.ones(len(o))],1); print('ön cam orta: y = %.4f z + %.4f'%tuple(np.linalg.lstsq(A,o[:,1],rcond=None)[0]),'z',o[:,2].min().round(3),o[:,2].max().round(3),'y',o[:,1].min().round(3),o[:,1].max().round(3)); 
    for x0 in (.35,.6,.7): m=np.abs(np.abs(on[:,0])-x0)<.06; print(' |x|~',x0,'z',on[m][:,2].min().round(3),on[m][:,2].max().round(3),'y',on[m][:,1].min().round(3),on[m][:,1].max().round(3))
    P,T=Z['Body_Seams|p'],Z['Body_Seams|t']; c,l=bilesen(T,len(P))
    for i in range(c): q=P[np.unique(T[l==i])] if False else P[T[np.array(l)==np.unique(l)[i]].ravel()]; print('dikiş',np.unique(l)[i],'x',q[:,0].min().round(2),q[:,0].max().round(2),'y',q[:,1].min().round(2),q[:,1].max().round(2),'z',q[:,2].min().round(2),q[:,2].max().round(2))
    a=parca('Windows',yalniz=[18])['P'].reshape(-1,3); print('kapı çerçevesi z→y:',[(round(z,2),round(a[np.abs(a[:,2]-z)<.03][:,1].max(),3)) for z in np.arange(-1.6,.6,.1) if (np.abs(a[:,2]-z)<.03).any()])
    for i in (3,4,5,6): q=parca('Windows',yalniz=[i])['P'].reshape(-1,3); print('parça',i,len(q)//3,q.min(0).round(2) if len(q) else '',q.max(0).round(2) if len(q) else '')
