# habiller.py PREFIXE PAS(1=fin,2=rapide) : contours des 3 photos, motifs, relief fin, couleurs, pièces étanches
import sys,time; from commun import *; from skimage import measure; from scipy.spatial import cKDTree; import scipy.sparse as sp, manifold3d as mf
t0=time.time(); dit=lambda *a: print(round(time.time()-t0,1),*a,flush=True)
pre,s=sys.argv[1],int(sys.argv[2]); I=np.load('base_info.npz'); ec,k0,lo,y0=float(I['ec']),float(I['k0']),I['lo'],float(I['y0']); G0=np.load('base_G.npy')[::s,::s,::s]; h=float(I['h'])*s; n=np.array(G0.shape); Q=np.load('deplacement.npz'); hd=float(Q['h'])
G=np.zeros(tuple(n),np.float32); yy,zz=np.mgrid[:n[1],:n[2]].astype(np.float32); D=np.stack([nd.gaussian_filter(Q['D'][a],1.2) for a in range(3)])
for i in range(n[0]): c=[np.full(yy.shape,i*h/hd,np.float32),yy*h/hd,zz*h/hd]; d=[nd.map_coordinates(D[a],c,order=1,mode='nearest')/h for a in range(3)]; G[i]=nd.map_coordinates(G0,[i+d[0],yy+d[1],zz+d[2]],order=1,mode='nearest')
del G0,D
from scipy.optimize import least_squares
cf,cc_=np.load('pface_cam2.npy'),np.load('pcote_cam2.npy'); nz=least_squares(lambda p:np.r_[np.array(proj(p[None],cf)[:2]).ravel()-(.198,.361),np.array(proj(p[None],cc_)[:2]).ravel()-(515/2782,945/2782)],[0,.15,.35]); ce=nz.x*ec; dit('nez mm',ce.round(1),'écart photos',(abs(nz.fun).max()*160/.72).round(2)); ra=np.array([5.6,4.8,5.6]); a0=np.floor((ce-12-lo)/h).astype(int); a1=np.minimum(np.ceil((ce+12-lo)/h).astype(int),n); gx=np.meshgrid(*[np.arange(a0[a],a1[a])*h+lo[a]-ce[a] for a in range(3)],indexing='ij'); k_=np.sqrt(sum((gx[a]/ra[a])**2 for a in range(3))); el=(k_-1)*ra.min(); sl=tuple(slice(a0[a],a1[a]) for a in range(3)); g_=G[sl]; hh_=np.clip(.5+.5*(g_-el)/2.,0,1); G[sl]=g_*(1-hh_)+el*hh_-2.*hh_*(1-hh_)
dit('contours'); ix=np.argwhere(abs(G)<2.3); P=(ix*h+lo).astype(np.float32); f=G[tuple(ix.T)]; gg=nd.gaussian_filter(G,.5/h); pn=np.stack([nd.sobel(gg,axis=a)[tuple(ix.T)] for a in range(3)],1); del gg; pn/=np.linalg.norm(pn,axis=1,keepdims=True)+1e-9; su=abs(f)<h*.8; surf=P[su]/ec; dit('bande',len(P)//1000,'k')
V=[('pface',1),('pdos',1),('pcote',1),('pcote',-1)]; R=[]
def ident(nom):
    if nom=='pcote': return np.load('pcote_id.npy')
    m=np.load(f'{nom}_final.npy')>.4; l,_=nd.label(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(9,9))),np.ones((3,3))); dl=nd.grey_dilation(l,(7,7)); return np.where(l>0,l,dl)
for nom,mi in V:
    c=np.load(f'{nom}_cam2.npy'); m=np.load(f'{nom}_final.npy'); de=np.load(f'{nom}_detail.npy'); L=cv2.imread(f'../vraie3d/{nom}l.png',-1); H,W=m.shape; S=np.array([mi,1,1],np.float32); hz=400; dm=profondeur(surf*S,c,hz,int(W*hz/H)+1); u,v,z=proj(P/ec*S,c); vu=z>nd.map_coordinates(dm,[np.clip(v*hz,0,hz-1),np.clip(u*hz,0,dm.shape[1]-1)],order=1)-2.6/ec; fa=((pn*S)@rot(*c[:3]).T)[:,2]*vu; q=[v*H,u*H]
    lab=cv2.cvtColor(cv2.GaussianBlur(L[:,:,:3],(0,0),3).astype(np.float32)/255,cv2.COLOR_BGR2LAB); br=lab[:,:,1]*1.2+lab[:,:,2]*.6; idm=ident(nom); ii=nd.map_coordinates(idm,q,order=0); ww=(ii>0)&(fa>.22)&su; o_=np.argsort(ii[ww],kind='stable'); ks,st_=np.unique(ii[ww][o_],return_index=True); zz_=z[ww][o_]; md=np.full(idm.max()+1,np.nan,np.float32)
    for a_,b_,k_ in zip(st_,np.r_[st_[1:],len(zz_)],ks): md[k_]=np.median(zz_[a_:b_])
    ii=np.where((ii>0)&(abs(z-np.nan_to_num(md)[ii])*ec>5.5),0,ii)
    R.append(dict(fa=fa,m=nd.map_coordinates(m,q,order=1),d=nd.map_coordinates(de,q,order=1),id=ii,b=nd.map_coordinates(br,[v*br.shape[0],u*br.shape[0]],order=1),aire=np.bincount(idm.ravel())))
dit('photos')
# un même motif vu sur deux photos : garder la vue la plus en face
C=[]
for k,r in enumerate(R):
    w=su&(r['id']>0)&(r['fa']>.22); i=r['id'][w]; r['garde']=np.zeros(len(r['aire']),bool); nb=np.bincount(i,minlength=len(r['aire'])); fm=np.bincount(i,r['fa'][w],minlength=len(nb))/np.maximum(nb,1)
    for j in np.where(nb*h*h>.8)[0]: C.append((fm[j]*(1.12 if k==0 else 1)-(.25 if k==3 else 0),k,j,nb[j]))
C.sort(reverse=True); pris=np.zeros(len(P),bool); ot=[0]*4
T=cKDTree(P[su]); 
for sc,k,j,nb in C:
    r=R[k]; w=su&(r['id']==j)&(r['fa']>.22)
    if sc<(.44,.42,.3,.05)[k] or (pris[w].mean()>.12 and nb>0): ot[k]+=1; continue
    r['garde'][j]=True; pris|=w
dit('motifs gardés',[int(r['garde'].sum()) for r in R],'doublons ôtés',ot)
mot=np.zeros(len(P),np.float32); num=np.zeros(len(P),np.float32); den=np.full(len(P),1e-4,np.float32)
for r in R: mot=np.maximum(mot,r['m']*r['garde'][r['id']]*(r['fa']>.16)); w=np.clip(r['fa'],0,1)**5; num+=w*r['d']; den+=w
det=num/den*np.clip(den/.1,0,1)
# couleur de chaque point de surface, lissée de proche en proche
i=np.where(abs(f)<h*.6)[0]; i=i[::max(1,len(i)//160000)]; X=P[i]; nu=np.zeros(len(i)); dn=np.full(len(i),1e-6)
for k,r in enumerate(R): b=r['b'][i]; w=np.clip(r['fa'][i]-(.45 if k==0 else .3),0,1)**2*(b>-3)*(1 if k!=3 else .6); nu+=w*np.tanh((b-(5,4,4.5,4.5)[k])/2.5); dn+=w
T=cKDTree(X); _,vo=T.query(X,k=9,workers=4); vo=vo[:,1:]; N_=pn[i]; we=np.clip(np.einsum('ij,ikj->ik',N_,N_[vo]),.02,1)**2; we/=we.sum(1,keepdims=True); x=nu/dn; x0=x.copy(); al=np.clip(dn/.08,0,1)*.5
for t in range(160): x=(1-al)*(we*x[vo]).sum(1)+al*x0 if t<150 else (we*x[vo]).sum(1)
yh=(X[:,1]/ec-y0)*160/1.9; rx=np.hypot(X[:,0],X[:,2]+8*k0); az=np.arctan2(X[:,0],-(X[:,2]+8*k0)); arr=(X[:,2]<1)&(yh>85)&(yh<99); nbz=40; ia=((az+np.pi)/(2*np.pi)*nbz).astype(int)%nbz; cr=np.full(nbz,np.nan)
for b in range(nbz):
    w=arr&(ia==b)
    if w.sum()<60: continue
    hb=np.arange(87.5,97,.6); me=[np.percentile(rx[w&(abs(yh-q)<.6)],50) if (w&(abs(yh-q)<.6)).sum()>4 else np.inf for q in hb]; cr[b]=hb[int(np.argmin(me))]
ok=~np.isnan(cr); cr=np.interp(np.arange(nbz),np.where(ok)[0],nd.median_filter(cr[ok],5)); cr=nd.gaussian_filter1d(cr,1.5,mode='wrap'); dit('creux du col',cr[ok].round(1).min(),cr[ok].round(1).max()); cz=np.interp((az+np.pi)/(2*np.pi)*nbz-.5,np.arange(nbz),cr); x=np.where(arr,np.where(yh<cz,1,-1),x)
x=np.where(yh<66,1,np.where(yh>99,-1,x)); l=x>0; A=sp.coo_matrix((np.ones(vo.size),(np.repeat(np.arange(len(i)),8),vo.ravel())),shape=(len(i),)*2).tocsr(); A=A+A.T
for t in range(3):
    for val in(True,False): q=np.where(l==val)[0]; _,cc=sp.csgraph.connected_components(A[q][:,q]); tt=np.bincount(cc); l[q[tt[cc]<.012*len(i)]]=not val
x=np.where(l,1.,-1.)
for t in range(14): x=.15*x+.85*(we*x[vo]).sum(1)
dit('couleurs, part marron',round(l.mean(),2))
ha=(P[:,1]/ec-y0)*160/1.9; mo=np.clip((mot-.25)/.5,0,1); mo=mo*mo*(3-2*mo); _,j=T.query(P,k=4,workers=4); marron=x[j].mean(1); f2=f-.55*mo-(.17+.13*(marron>0))*det*(1-mo); sol=y0*ec+1.2
ax=[np.arange(n[a])*h+lo[a] for a in range(3)]; G[tuple(ix.T)]=f2; G=np.maximum(G,(sol-ax[1])[None,:,None]).astype(np.float32); sol_=sol
def maille(g,nom,mini=3.):
    v,fa,_,_=measure.marching_cubes(np.pad(g,1,constant_values=3.),0.); v=(v-1)*h+lo; v=np.c_[v[:,0],-v[:,2],v[:,1]-sol].astype(np.float32); fa=fa.astype(np.uint32); si=np.einsum('ij,ij->i',v[fa[:,0]].astype(float),np.cross(v[fa[:,1]].astype(float),v[fa[:,2]].astype(float))).sum(); q=mf.Manifold(mf.Mesh(v,np.ascontiguousarray(fa if si>0 else fa[:,::-1])))
    K=[c.simplify(.015).to_mesh() for c in q.decompose() if c.volume()>mini]; t=trimesh.util.concatenate([trimesh.Trimesh(m.vert_properties[:,:3],m.tri_verts,process=False) for m in K]); t=trimesh.util.concatenate([p for p in t.split(only_watertight=False) if p.volume>.05]); t.export(nom); dit(nom,q.status().name,len(t.faces),'faces, morceaux',len(K),'étanche',t.is_watertight,t.extents.round(1),'cm3',round(t.volume/1000,1)); return t
maille(G,pre+'_1couleur.stl',50)
# champ marron / noir dans tout le volume : couleur de la surface la plus proche
e=max(1,round(.75/h)); g3=np.stack(np.meshgrid(*[a[::e] for a in ax],indexing='ij'),-1).reshape(-1,3).astype(np.float32); pr=(abs(G[::e,::e,::e])<9).ravel()&(G[::e,::e,::e].ravel()<2.5); cc=np.full(len(g3),-1.,np.float32); _,j=T.query(g3[pr],k=3,workers=4); cc[pr]=x[j].mean(1); cc=nd.gaussian_filter(cc.reshape([len(a[::e]) for a in ax]),.9/(h*e))
Cc=np.zeros(tuple(n),np.float32)
for i in range(n[0]): Cc[i]=nd.map_coordinates(cc,[np.full(yy.shape,i/e,np.float32),yy/e,zz/e],order=1,mode='nearest')*1.5
g=np.full(tuple(n),3.,np.float32); g[tuple(ix.T)]=np.maximum((.5-mot)*1.6,-1.-f); g=np.maximum(g,G); lb,nb=nd.label(g<0); tv=np.bincount(lb.ravel())*h**3; pt=tv<.5; pt[0]=False; g[nd.binary_dilation(pt[lb])&(g<1)&~nd.binary_dilation((lb>0)&~pt[lb])]=3.; del lb; dit('pièces dorées',int(nb-pt.sum()))
maille(g,pre+'_dore.stl',.05); g=np.maximum(G,-g); maille(np.maximum(g,Cc),pre+'_noir.stl',1); maille(np.maximum(g,-Cc),pre+'_marron.stl',1)
