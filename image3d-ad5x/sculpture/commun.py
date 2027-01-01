# repère : Y en haut, devant = +Z ; caméra = azimut, hauteur, roulis, perspective, échelle, décalages
import numpy as np, trimesh, cv2
from scipy import ndimage as nd
def rot(az,el,ro):
    c,s=np.cos,np.sin; A=np.array([[c(az),0,-s(az)],[0,1,0],[s(az),0,c(az)]]); E=np.array([[1,0,0],[0,c(el),-s(el)],[0,s(el),c(el)]]); R=np.array([[c(ro),-s(ro),0],[s(ro),c(ro),0],[0,0,1]]); return R@E@A
def proj(P,c):                                   # rend u, v en fraction de la hauteur de photo, et z (vers la caméra)
    q=P@rot(*c[:3]).T; f=c[4]/(1-c[3]*q[:,2]); return q[:,0]*f+c[5],-q[:,1]*f+c[6],q[:,2]
def silhouette(P,c,h,w):
    u,v,_=proj(P,c); i=np.round(v*h).astype(int); j=np.round(u*h).astype(int); k=(i>=0)&(i<h)&(j>=0)&(j<w); m=np.zeros((h,w),bool); m[i[k],j[k]]=1; return nd.binary_closing(np.pad(m,4),np.ones((3,3)),2)[4:-4,4:-4]
def profondeur(P,c,h,w):                         # carte de profondeur visible (la plus proche de la caméra)
    u,v,z=proj(P,c); i=np.round(v*h).astype(int); j=np.round(u*h).astype(int); k=(i>=0)&(i<h)&(j>=0)&(j<w); d=np.full((h,w),-9.,np.float32); np.maximum.at(d,(i[k],j[k]),z[k].astype(np.float32)); return nd.grey_closing(nd.maximum_filter(d,3),5)
