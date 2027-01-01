# motifs dorés : plus clairs ET plus jaunes que le fond local (fond = médiane large, insensible aux traits fins)
import cv2,numpy as np
S={'pface':'face.png','pdos':'dos.png'}
for n in ('pface','pdos'):
    a=cv2.imread(f'../vraie3d/{n}.png',-1); m=(a[:,:,3]>0).astype(np.uint8); h,w=m.shape
    o=cv2.resize(cv2.imread(S[n]),(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    o=cv2.bilateralFilter(o,5,.04,3); B,G,R=cv2.split(o); lum=(.2*B+.5*G+.3*R)
    u=(255*np.clip(lum/np.percentile(lum[m>0],99),0,1)**.5*m).astype(np.uint8)          # lumière
    j=(255*np.clip((R-B)/np.percentile((R-B)[m>0],99),0,1)**.6*m).astype(np.uint8)       # jaune
    k=61 if n=='pface' else 45
    f=lambda x: np.clip(x.astype(np.float32)-cv2.medianBlur(x,k).astype(np.float32),0,None)
    du,dj=f(u),f(j); g=np.sqrt(np.clip(du/38,0,1.3)*np.clip(dj/42,0,1.3))*cv2.erode(m,np.ones((7,7),np.uint8))
    g=np.clip((g-.3)/.35,0,1); b=(g>.5).astype(np.uint8); c,l,st,_=cv2.connectedComponentsWithStats(b,8)
    bon=np.zeros(c,bool); bon[1:]=st[1:,4]>=25; g*=cv2.dilate(bon[l].astype(np.uint8),np.ones((3,3),np.uint8))
    np.save(f'{n}_motif.npy',g.astype(np.float32)); cv2.imwrite(f'{n}_motif.png',(g*255).astype(np.uint8))
