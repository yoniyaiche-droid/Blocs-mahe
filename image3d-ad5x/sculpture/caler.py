# caler.py PIECE.stl PHOTO(pface|pdos) AZIMUT0 : cherche la caméra qui superpose la sculpture à la photo
import sys; from commun import *; from scipy.optimize import minimize
M=trimesh.load(sys.argv[1]); n=sys.argv[2]; a=cv2.imread(f'../vraie3d/{n}.png',-1)[:,:,3]; H=220; W=round(a.shape[1]*H/a.shape[0]); m=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA)>127
np.random.seed(0); P=trimesh.sample.sample_surface(M,90000,seed=0)[0]; P=P-M.bounds.mean(0)
D=nd.distance_transform_edt(~m)+nd.distance_transform_edt(m); y,x=np.where(m); hh=(y.max()-y.min())/H; cx=(x.max()+x.min())/2/H; cy=(y.max()+y.min())/2/H
def cout(c):
    s=silhouette(P,c,H,W); e=s!=m; return (D*e).sum()/m.sum()+abs(c[3])*.02+abs(c[2])*.3
best=None
for da in (-.5,-.25,0,.25,.5):
    c=np.array([float(sys.argv[3])+da,.05,0,.1,hh/M.extents[1],cx,cy]); r=minimize(cout,c,method='Nelder-Mead',options=dict(maxfev=260,initial_simplex=np.vstack([c]+[c+np.eye(7)[i]*[.15,.12,.04,.15,.03,.02,.02][i] for i in range(7)])))
    if best is None or r.fun<best.fun: best=r
c=best.x; r=minimize(cout,c,method='Nelder-Mead',options=dict(maxfev=500,initial_simplex=np.vstack([c]+[c+np.eye(7)[i]*[.08,.06,.02,.08,.015,.01,.01][i] for i in range(7)]))); c=r.x
s=silhouette(P,c,H,W); print(n,'recouvrement',round((s&m).sum()/(s|m).sum(),3),'coût',round(r.fun,3),'caméra',c.round(3)); np.save(f'{n}_cam.npy',np.r_[c,M.bounds.mean(0)])
v=np.zeros((H,W,3),np.uint8); v[m]=(0,0,200); v[s]=v[s]+np.array((0,200,0),np.uint8); cv2.imwrite(f'{n}_cale.png',cv2.resize(v,None,fx=3,fy=3,interpolation=0))
