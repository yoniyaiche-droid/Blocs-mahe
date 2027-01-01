# relief fin (mailles, lacets, coutures, contour du visage) : luminance locale de la photo, motifs retirés
import cv2,numpy as np
for n in('pface','pdos'):
    a=cv2.imread(f'../vraie3d/{n}.png',-1); g=np.load(f'{n}_final.npy'); m=(a[:,:,3]>0); k=cv2.dilate((g>.2).astype(np.uint8),cv2.getStructuringElement(2,(9,9)))
    f=a[:,:,:3].copy(); f[~m]=0; b=cv2.inpaint(f,k,5,cv2.INPAINT_NS); L=cv2.cvtColor(b.astype(np.float32)/255,cv2.COLOR_BGR2LAB)[:,:,0]; w=cv2.erode(m.astype(np.float32),np.ones((5,5))); B=lambda x,s: cv2.GaussianBlur(x*w,(0,0),s)/np.maximum(cv2.GaussianBlur(w,(0,0),s),1e-3)
    d=B(L,1.6)-B(L,11); s=np.sqrt(B(d*d,60))+1.2; d=np.clip(d/(1.6*s),-1,1)*cv2.erode(m.astype(np.float32),np.ones((15,15)))*(1-cv2.GaussianBlur(k.astype(np.float32),(0,0),2)*.9); np.save(f'{n}_detail.npy',d.astype(np.float32)); cv2.imwrite(f'{n}_detail.png',((d+1)*127).astype(np.uint8))
