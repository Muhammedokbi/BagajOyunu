"""İç mekân: göğüs, orta konsol, direksiyon, koltuklar, kapı kolçakları. Koordinat: kabin (şasi = kabin + K)."""
import numpy as np, pickle, time, sys
from concurrent.futures import ProcessPoolExecutor
from ag import *
import os; S=os.environ.get('ARABA_IS','./araba-is/'); K=.085
IC=['ic_yumusak','ic_piyano','ic_celik','ic_kirmizi','ic_deri2']; 
def don(y,z,a): c,s=np.cos(a),np.sin(a); return y*c-z*s,y*s+z*c
yk=lambda q,w,h,r: np.sqrt(np.maximum(np.abs(q[0])-w+r,0)**2+np.maximum(np.abs(q[1])-h+r,0)**2)+np.minimum(np.maximum(np.abs(q[0])-w+r,np.abs(q[1])-h+r),0)-r
def torpido(x,y,z):
    ax=np.abs(x); bom=.012*np.cos(x*1.9)-.05*yumusak(.62,.84,ax)
    ust=kutu(x,y-.858-bom,z-.655,.845,.078,.150,.055); alt=kutu(x,y-.70,z-.650,.82,.115,.105,.05); d=smin(ust,alt+.0,.02)
    d=smax(d,-kutu(x,y-.781,z-.505,.80,.0065,.035,.004),.006) # süs çıtasının yuvası
    bin_=kutu(x-.36,y-.940-.02*np.cos((x-.36)*6),z-.585,.198,.060,.112,.045); d=smin(d,bin_,.045)
    yy,zz=don(y-.80,z-.587,-.16); orta=kutu(x,yy,zz,.139,.150,.077,.02); d=smin(d,orta,.025)
    d=smax(d,-kutu(x-.36,y-.924,z-.455,.171,.050,.052,.03),.010) # gösterge oyuğu
    d=smax(d,-kutu(x,yy-.034,zz+.122,.1255,.1045,.056,.012),.003) # ekran ve düğme yuvası
    for cx,w in ((-.36,.150),(.672,.066),(-.70,.066)): d=smax(d,-kutu(x-cx,y-.845,z-.500,w,.030,.036,.012),.006)
    return d
def izgaralar(x,y,z):
    d=np.full_like(x,9.)
    for cx,w in ((-.36,.146),(.672,.062),(-.70,.062)):
        for i in range(4): yy,zz=don(y-(.823+i*.0145),z-.522,.45); d=np.minimum(d,kutu(x-cx,yy,zz,w,.0019,.013,.001))
    return d
def konsol(x,y,z):
    g=kutu(x,y-.44,z-.06,.118,.115,.46,.03); yy,zz=don(y-.60,z-.44,-.62); r=kutu(x,yy,zz,.117,.05,.17,.03); d=smin(g,r,.05); d=smin(d,kutu(x,y-.582,z+.23,.098,.036,.155,.03),.02)
    for zc in (.0,.105): d=smax(d,.034-np.hypot(x-.045,z-zc)+np.maximum(0,.5-y)*3,.006) if False else smax(d,-np.maximum(np.hypot(x-.052,z-zc)-.036,.50-y),.006)
    return smax(d,-kutu(x+.045,y-.56,z-.16,.042,.03,.10,.012),.006)
def vites(x,y,z): return np.minimum(smin(kapsul(x,y,z,(-.045,.555,.175),(-.045,.655,.150),.011,.013),kutu(x+.045,y-.668,z-.147,.046,.017,.019,.013),.02),kutu(x+.045,y-.553,z-.16,.034,.006,.085,.004))
def kolon(x,y,z): d=kapsul(x,y,z,(.36,.835,.36),(.36,.79,.62),.050,.062); d=smin(d,kapsul(x,y,z,(.40,.862,.385),(.535,.885,.372),.0075,.0105),.012); return smin(d,kapsul(x,y,z,(.32,.862,.385),(.185,.885,.372),.0075,.0105),.012)
def koltuk(x,y,z): # x: koltuk ortasına göre
    ax=np.abs(x); o=kutu(x,y-.470-.03*yumusak(.0,.2,z+.12)*0,z+.12,.235,.078,.262,.06); o=smin(o,kapsul(ax,y,z,(.205,.535,.10),(.212,.548,-.30),.048,.052),.05); o=smax(o,-(np.hypot(ax/.150,(y-.60)/.066)-1)*.05,.02)
    yy,zz=don(y-.50,z+.375,-.21); s=kutu(x,yy-.30,zz,.225-.03*yumusak(.35,.6,yy),.325,.050,.045); s=smin(s,kapsul(ax,yy,zz,(.200,.07,.035),(.178,.47,.030),.050,.044),.05); s=smax(s,-(np.hypot(ax/.140,(zz-.092)/.060)-1)*.05,.02)
    b=kutu(x,yy-.705,zz-.004,.118,.088,.042,.04); d=smin(o,s,.05); return smin(d,b,.035)
def dikis(): # koltukta kırmızı dikiş izleri: sırtta ve minderde, yüzeye indirilmiş
    L=[]
    for q in (-1,1):
        n=[]
        for t in np.linspace(.05,.50,16): yy,zz=t,.075; n.append((q*(.137-.012*t),.50+yy*np.cos(.21)-zz*np.sin(.21)*-1*0+0,-.375-yy*np.sin(.21)+zz))
        L.append(yuzeye(koltuk,n)); L.append(yuzeye(koltuk,[(q*.140,.575,z) for z in np.linspace(.11,-.27,14)]))
    return L
def arka(x,y,z): o=kutu(x,y-.440,z+.86,.66,.085,.255,.06); yy,zz=don(y-.46,z+1.09,-.24); s=kutu(x,yy-.27,zz,.68,.30,.065,.055); d=smin(o,s,.05); d=smin(d,kutu(np.abs(x)-.36,yy-.60,zz,.115,.06,.04,.035),.03); return smax(d,-(np.abs(x)-.004+np.maximum(0,.0)),.01) if False else d
def direksiyon(x,y,z):
    r=np.hypot(x,y); a=np.arctan2(x,y); duz=np.where(y<-.150,np.hypot(np.maximum(np.abs(x)-.102,0),y+.158),np.abs(r-.188)); simit=np.sqrt(np.where((y<-.112)&(np.abs(x)<.125),np.minimum(np.abs(r-.188),np.hypot(np.maximum(np.abs(x)-.118,0),y+.152)),np.abs(r-.188))**2+z**2)-(.0150+.0022*np.exp(-((np.abs(a)-1.15)/.35)**2)); simit=np.where(y<-.170,np.maximum(simit,-.170-y),simit)
    kol=np.minimum(kutu(np.abs(x)-.118,y-.004-.05*(np.abs(x)-.118),z-.010,.072,.021,.0085,.007),kutu(np.abs(x)-.034+.10*(y+.10),y+.100,z-.010,.0125,.062,.008,.007)); gob=kutu(x,y+.004+.05*np.abs(x),z+.004,.070,.056,.030,.028); mil=kapsul(x,y,z,(0,0,.02),(0,0,.30),.030); return smin(np.minimum(simit,mil),smin(kol,gob,.02),.010)
def simge(x,y,z): return np.minimum(np.minimum(kutu(np.abs(x)-.118,y-.001,z+.002,.040,.009,.004,.003),kutu(x,y-.186,z+.013,.0085,.0105,.0042,.002)*1.0),kutu(np.abs(x)-.034+.10*(y+.10),y+.105,z+.0005,.0055,.040,.003,.002))
def kulak(x,y,z): return kutu(np.abs(x)-.118,y-.045,z-.034,.018,.045,.0025,.002)
def kolcak(x,y,z): d=smin(kutu(x-.795,y-.595,z+.03,.050,.030,.30,.022),kutu(x-.822,y-.52,z+.03,.030,.09,.34,.028),.04); d=smin(d,kapsul(x,y,z,(.775,.70,.18),(.790,.72,.33),.013),.03); return smax(d,-kutu(x-.785,y-.632,z-.02,.022,.014,.075,.010),.005)
def hoparlor(x,y,z): return np.maximum(np.abs(np.hypot(y-.42,z-.30)-.080)-.005,np.abs(x-.838)-.012)
IS={ # ad: (alan, alt, üst, adım, üçgen, malzeme)
 'torpido':(torpido,(-.90,.56,.44),(.90,1.04,.85),.0068,15000,'ic_yumusak'),'konsol':(konsol,(-.14,.30,-.43),(.14,.78,.62),.0062,5000,'ic_yumusak'),'vites':(vites,(-.11,.53,.05),(.03,.70,.27),.0036,1500,'ic_celik'),'kolon':(kolon,(.17,.71,.29),(.55,.93,.70),.0055,1800,'ic_yumusak'),
 'koltuk':(koltuk,(-.30,.36,-.70),(.30,1.35,.18),.0088,8200,'ic_deri2'),'arka':(arka,(-.72,.33,-1.42),(.72,1.18,-.56),.0125,5200,'ic_deri2'),'direksiyon':(direksiyon,(-.215,-.19,-.05),(.215,.215,.34),.0045,9000,'ic_deri2'),
 'kolcak':(kolcak,(.70,.40,-.42),(.90,.76,.37),.0062,2600,'ic_yumusak'),'hoparlor':(hoparlor,(.815,.32,.20),(.86,.52,.40),.0042,900,'ic_celik')}
def izgaraAg(): return topla(*[kutuAg((cx,.823+i*.0145,.522),(w,.0021,.013),.0008,donX(-.45)) for cx,w in ((-.36,.146),(.672,.062),(-.70,.062)) for i in range(4)],*[kutuAg((cx+k*w,.845,.516),(.0016,.030,.010),.0006) for cx,w in ((-.36,.146),(.672,.062),(-.70,.062)) for k in (-.5,0,.5)])
def simgeAg(): return topla(*[kutuAg((q*.122,.004,-.0008),(.040,.0085,.0035),.0014) for q in (-1,1)],*[kutuAg((q*.0345,-.100,-.0002),(.0052,.040,.003),.0012,donZ(q*-.10)) for q in (-1,1)],kutuAg((0,-.0045,-.0345),(.020,.0085,.0016),.0008))
def kirmiziAg(): return boru([(np.sin(a)*.188,np.cos(a)*.188,0) for a in np.linspace(-.05,.05,5)],.0159,yan=14)
def kulakAg(): return topla(*[kutuAg((q*.128,.052,.036),(.017,.040,.0022),.0012,donZ(q*-.12)) for q in (-1,1)])
def yap(ad): f,lo,hi,h,n,m=IS[ad]; return ad,yuzey(f,lo,hi,h,n,0)
if __name__=='__main__':
    t=time.time()
    with ProcessPoolExecutor(3) as ex: O=dict(ex.map(yap,IS))
    print({k:len(v['P']) for k,v in O.items()},round(time.time()-t,1)); pickle.dump(O,open(S+'ic.pkl','wb'))
