# fait épouser à la sculpture les contours des photos : caméra, puis petit déplacement lisse, plusieurs tours
import sys,time; from commun import *; from scipy.optimize import minimize
t0=time.time(); I=np.load('base_info.npz'); ec=float(I['ec']); s=2; G=nd.gaussian_filter(np.load('base_G.npy'),.6)[::s,::s,::s]; h=float(I['h'])*s; lo=I['lo']; n=np.array(G.shape)
gr=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3).astype(np.float32); W_=gr*h+lo                                  # mm
HZ=400; M={}
for k in('pface','pdos','pcote'):
    a=cv2.imread(f'../vraie3d/{k}.png',-1)[:,:,3]; a=cv2.GaussianBlur(a,(0,0),3); w=round(a.shape[1]*HZ/a.shape[0]); m=cv2.resize(a,(w,HZ),interpolation=cv2.INTER_AREA)>127; l,c=nd.label(m); m=l==1+np.argmax(nd.sum(m,l,range(1,c+1))); M[k]=nd.binary_fill_holes(m) if k!='pface' else m
def surface(F): return (np.argwhere(abs(F)<h*.75)*h+lo)/ec
def caler(P,m,c0,fin=False):
    H=200; q=cv2.resize(m.astype(np.uint8)*255,(round(m.shape[1]/2),H),interpolation=cv2.INTER_AREA)>127; D=nd.distance_transform_edt(~q)+nd.distance_transform_edt(q); P=P[::max(1,len(P)//90000)]
    f=lambda c:(D*(silhouette(P,c,*q.shape)!=q)).sum()/q.sum()+abs(c[3])*.02+abs(c[2])*.3
    e=np.array([.1,.08,.02,.1,.015,.012,.012])*(.4 if fin else 1); r=minimize(f,c0,method='Nelder-Mead',options=dict(maxfev=260,initial_simplex=np.vstack([c0]+[c0+np.eye(7)[i]*e[i] for i in range(7)]))); return r.x,r.fun
P=surface(G); C={k:np.load(f'{k}_cam.npy')[:7] for k in('pface','pdos')}
y,x=np.where(M['pcote']); best=None
for az in(1.57,1.37,1.77,-1.57,-1.37,-1.77):
    c,f=caler(P,M['pcote'],np.array([az,.08,0,.15,(y.max()-y.min())/HZ/float(I['ext'][1]),(x.max()+x.min())/2/HZ,(y.max()+y.min())/2/HZ])); 
    if best is None or f<best[1]: best=(c,f)
C['pcote']=best[0]; print('côté : caméra',best[0].round(3),'coût',round(best[1],3),flush=True)
sd=lambda m: np.clip(nd.distance_transform_edt(m)-nd.distance_transform_edt(~m),-25,25).astype(np.float32)
def demons(mo,ph,sig):                            # déplacement (cible -> source) en pixels
    a,b=sd(mo),sd(ph); d=np.zeros((2,)+a.shape,np.float32); yy,xx=np.mgrid[:a.shape[0],:a.shape[1]].astype(np.float32); g0=np.array(np.gradient(nd.gaussian_filter(b,1.5)))
    for i in range(160):
        e=nd.map_coordinates(a,[yy+d[0],xx+d[1]],order=1,mode='nearest')-b; w=np.exp(-(b/14)**2); d-=.5*e*w*g0/(np.maximum((g0**2).sum(0),.3)); d=np.stack([nd.gaussian_filter(k,sig if i>40 else sig*1.6) for k in d]) if i%4==3 else d
    return d
DT=np.zeros((3,)+tuple(n),np.float32); F=G; 
def iou(a,b): return (a&b).sum()/(a|b).sum()
for tour,(sig) in enumerate((9,7,6)):
    for k in('pcote','pface','pdos'):
        P=surface(F); C[k],_=caler(P,M[k],C[k],True); m=silhouette(P,C[k],*M[k].shape); av=iou(m,M[k]); d=demons(m,M[k],sig)
        c=C[k]; u,v,z=proj(W_/ec,c); f=c[4]/(1-c[3]*z)*HZ; q=[np.clip(v*HZ,0,HZ-1),np.clip(u*HZ,0,m.shape[1]-1)]; dv=nd.map_coordinates(d[0],q,order=1)/f; du=nd.map_coordinates(d[1],q,order=1)/f
        R=rot(*c[:3]); w=(np.stack([du,-dv,0*du],1)@R)*ec; pos=((W_+w-lo)/h).T       # mm -> grille source
        DT=np.stack([w[:,a].reshape(n)+nd.map_coordinates(DT[a],pos,order=1,mode='nearest').reshape(n) for a in range(3)]); F=nd.map_coordinates(G,((W_+DT.reshape(3,-1).T-lo)/h).T,order=1,mode='nearest').reshape(n)
        print(tour,k,'recouvrement',round(av,3),'->',round(iou(silhouette(surface(F),c,*m.shape),M[k]),3),'déplacement max mm',round(float(abs(w).max()),1),round(time.time()-t0),'s',flush=True)
P=surface(F)
for k in C: C[k],_=caler(P,M[k],C[k],True); m=silhouette(P,C[k],*M[k].shape); print('final',k,round(iou(m,M[k]),3),C[k].round(3)); np.save(f'{k}_cam2.npy',C[k]); v=np.zeros(m.shape+(3,),np.uint8); v[M[k]]=(0,0,200); v[m]+=np.array((0,200,0),np.uint8); cv2.imwrite(f'{k}_cale2.png',cv2.resize(v,None,fx=2,fy=2,interpolation=0))
np.savez('deplacement.npz',D=DT,h=h,lo=lo); np.save('F.npy',F)
