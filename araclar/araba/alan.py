"""Gövde, tavan ve cam uzaklıklarını 2,5 cm'lik ızgarada bir kez hesaplar, saklar."""
import numpy as np, time
from ag import *; from cam import *
if __name__=='__main__':
    t=time.time(); H=.025; LO=np.array([-1.2,0,-2.95]); N=np.array([97,63,218]); X=np.meshgrid(*[LO[i]+np.arange(N[i])*H for i in range(3)],indexing='ij'); q=np.stack(X,-1)
    
    from scipy.ndimage import distance_transform_edt as edt
    def icinde(a): # kapalı ağda düşey ışınla sayma: altındaki yüzey sayısı tekse nokta içeridedir
        P=a['P']; xs,zs,ys=LO[0]+np.arange(N[0])*H+1.7e-5,LO[2]+np.arange(N[2])*H+2.3e-5,LO[1]+np.arange(N[1])*H; say=np.zeros(tuple(N),np.int16)
        for t in P:
            x,y,z=t[:,0],t[:,1],t[:,2]; i0,i1=np.searchsorted(xs,[x.min(),x.max()]); k0,k1=np.searchsorted(zs,[z.min(),z.max()])
            if i0==i1 or k0==k1: continue
            gx,gz=np.meshgrid(xs[i0:i1],zs[k0:k1],indexing='ij'); de=(z[1]-z[2])*(x[0]-x[2])+(x[2]-x[1])*(z[0]-z[2])
            if abs(de)<1e-14: continue
            u=((z[1]-z[2])*(gx-x[2])+(x[2]-x[1])*(gz-z[2]))/de; v=((z[2]-z[0])*(gx-x[2])+(x[0]-x[2])*(gz-z[2]))/de; w=1-u-v
            for i,k in np.argwhere((u>=0)&(v>=0)&(w>=0)): yy=u[i,k]*y[0]+v[i,k]*y[1]+w[i,k]*y[2]; say[i0+i,np.searchsorted(ys,yy):,k0+k]+=1
        return say%2==1
    def tam(F,u,a):
        b=np.isnan(F); m=edt(b); s=np.where(icinde(a),-1,1); return (np.where(b,u+m*H,np.abs(F))*s).astype(np.float32)
    sB=Uzak(parca('Body'),.014); print('gövde örnek',len(sB.p),round(time.time()-t,1),flush=True); FB=tam(sB(q,.16),.16,parca('Body')); print('gövde',round(time.time()-t,1),flush=True)
    sR=Uzak(parca('Roof'),.014); FR=tam(sR(q,.16),.16,parca('Roof')); print('tavan',round(time.time()-t,1),flush=True)
    tG=cKDTree(np.concatenate([ornekle(c['yuz'],.012)[0] for c in CAM.values()])); d,_=tG.query(q.reshape(-1,3),workers=4,distance_upper_bound=.3); FG=np.minimum(d,.3).reshape(q.shape[:-1]).astype(np.float32); np.savez(S+'alan.npz',B=FB,R=FR,G=FG,LO=LO,H=H); print('cam',round(time.time()-t,1),flush=True)
else:
    A=np.load(S+'alan.npz'); LO,H=A['LO'],float(A['H'])
    def _f(F,o):
        from scipy.ndimage import spline_filter
        K=spline_filter(F.astype(np.float64),3) if o==3 else F
        def g(p): p=np.asarray(p,float); return map_coordinates(K,((p.reshape(-1,3)-LO)/H).T,order=o,mode='nearest',prefilter=False).reshape(p.shape[:-1])
        return g
    aB,aR,aG=_f(A['B'],3),_f(A['R'],3),_f(A['G'],1)

    def yakin(kaba,ince): # yüzeye değince ince ölçü, uzakta sağlam işaretli ızgara
        def g(p): k=kaba(p); i=ince(p,.06); m=(np.abs(k)<.03)&~np.isnan(i)&(np.abs(i)<.05); return np.where(m,i,k)
        return g
