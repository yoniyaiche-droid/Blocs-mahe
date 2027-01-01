# fin.py HAUTEUR MAILLE PREFIXE [couleurs]
import sys,time; from commun import *; from scipy.spatial import cKDTree; from skimage import measure; import manifold3d as mf
t0=time.time(); dit=lambda *a: print(round(time.time()-t0,1),*a,flush=True)
HT,h,pre=float(sys.argv[1]),float(sys.argv[2]),sys.argv[3]; A=trimesh.load('../vraie3d/pface.stl'); B=trimesh.load('../vraie3d/pfacel.stl'); ec=HT/A.extents[1]; k0=HT/160
for M in(A,B): M.apply_translation(-M.bounds.mean(0))
T,_,c=trimesh.registration.icp(trimesh.sample.sample_surface(B,15000,seed=1)[0],trimesh.sample.sample_surface(A,40000,seed=1)[0],max_iterations=40,reflection=False,scale=False); B.apply_transform(T); dit('écart des deux',round(c**.5*160/1.9,2),'mm'); y0=A.bounds[0,1]
b0=np.minimum(A.bounds[0],B.bounds[0]); b1_=np.maximum(A.bounds[1],B.bounds[1]); n=np.ceil(((b1_-b0)*ec+6)/h).astype(int)+1; lo=b0*ec-3; ax=[np.arange(n[i])*h+lo[i] for i in range(3)]; dit('grille',n,n.prod()//10**6,'M'); haut=(ax[1]-y0*ec)/k0             # hauteur en mm pour une pièce de 160
sm=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def champ(M,y1,y2):                              # distance signée, seulement entre deux hauteurs
    S=np.vstack([M.vertices,M.triangles_center])*ec; Q=np.vstack([M.vertex_normals,M.face_normals]); K=cKDTree(S); a,b=max(0,np.searchsorted(haut,y1)),np.searchsorted(haut,y2); q=(n[0],b-a,n[2]); i=np.round((S-lo)/h).astype(int); i[:,1]-=a; i=i[(i[:,1]>=0)&(i[:,1]<b-a)&(i[:,0]>=0)&(i[:,0]<n[0])&(i[:,2]>=0)&(i[:,2]<n[2])]; o=np.zeros(q,bool); o[tuple(i.T)]=1
    for k in range(int(np.ceil(2.2/h))): o=nd.binary_dilation(o,nd.generate_binary_structure(3,1+k%2))
    ix=np.argwhere(o); P=ix*h+lo; P[:,1]+=a*h; d,j=K.query(P.astype(np.float32),k=3,workers=4); w=1/(d+.05)**2; f=sum(w[:,e]*np.einsum('ij,ij->i',P-S[j[:,e]],Q[j[:,e]]) for e in range(3))/w.sum(1); f=np.where(d[:,0]>1.2,np.sign(f)*d[:,0],f)
    l,_=nd.label(~o); G=np.full(q,-3.,np.float32); bo=np.unique(np.r_[l[0].ravel(),l[-1].ravel(),l[:,:,0].ravel(),l[:,:,-1].ravel()]); G[np.isin(l,bo[bo>0])]=3.; G[tuple(ix.T)]=np.clip(f,-3,3); return G,a,b
GA,a1,b1=champ(A,62,999); GB,a2,b2=champ(B,-9,84); dit('deux champs')
# tête : arrière du crâne arrondi d'après la photo de dos
hh=haut[a1:b1]; from scipy.interpolate import PchipInterpolator as PC; r=np.clip(PC([88,90.5,92.5,95,97.5,101,105,109,114,120],[1,1,.78,.79,.84,.905,.95,.98,.997,1])(np.clip(hh,88,120)),.5,1); X,Z=ax[0],ax[2]; zc=-8*k0
for m,(y,ra) in enumerate(zip(hh,r)):
    if ra>.9995: continue
    f=1+(1/ra-1)*(1-sm(Z/k0,-11,3)); xi=(X[:,None]*f[None]-lo[0])/h; zi=np.broadcast_to(((Z-zc)*f+zc-lo[2])/h,xi.shape); GA[:,m]=nd.map_coordinates(GA[:,m],[xi,zi],order=1,mode='nearest')
# visage : effacer les traits mal compris autour des yeux
L=nd.gaussian_filter(GA,2.2*k0/h); yy=hh[None,:,None]; xx=(X/k0)[:,None,None]; zz=(Z/k0)[None,None,:]; w=sm(yy,104,108)*(1-sm(yy,136,141))*sm(zz,-2,4)*(1-sm(abs(xx),21,25)); GA=(GA*(1-w)+L*w).astype(np.float32); del L,w
GA=nd.gaussian_filter(GA,.5*k0/h); GB=nd.gaussian_filter(GB,.75*k0/h); w=sm(haut,68,80)[None,:,None].astype(np.float32); G=np.zeros(n,np.float32); G[:,a1:b1]+=GA*w[:,a1:b1]; G[:,a2:b2]+=GB*(1-w[:,a2:b2]); del GA,GB; dit('fusion')
np.save('base_G.npy',G); np.savez('base_info.npz',lo=lo,h=h,ec=ec,y0=y0,k0=k0,ext=A.extents); dit('enregistré')
