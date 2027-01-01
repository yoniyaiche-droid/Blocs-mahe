# motifs du côté : chaque motif est posé par ses 4 pointes (haut, droite, bas, gauche) relevées sur la photo agrandie 2 fois
import cv2,numpy as np
from scipy import ndimage as nd
N=241; y,x=np.mgrid[-1:1:N*1j,-1:1:N*1j]*1.08
def pet(c,a,b,ang): X=x*np.cos(ang)+y*np.sin(ang); Y=-x*np.sin(ang)+y*np.cos(ang); t=(X-c)/a; return (abs(t)<1)&(abs(Y)<b*(1-t*t)**.8)
H4=[0,np.pi/2,np.pi,-np.pi/2]
etoile=(abs(x)**.67+abs(y)**.67<1); trou=np.zeros_like(etoile)
for a in H4: trou|=pet(.37,.29,.125,a)
etoile=etoile&~trou|(np.hypot(x,y)<.085)
fleur=np.zeros_like(etoile)
for a in H4: fleur|=pet(.5,.5,.27,a)
fleur|=np.hypot(x,y)<.25; fleur&=~(np.hypot(x,y)<.1)
rond=np.hypot(x,y)<1; tr=np.zeros_like(rond)
for a in H4: tr|=pet(.45,.33,.25,a+np.pi/4)
rond=rond&~tr|(np.hypot(x,y)<.1)
T={'A':etoile,'B':fleur,'C':rond}; q=(N-1)/2; src=np.float32([[q,q-q/1.08],[q+q/1.08,q],[q,q+q/1.08],[q-q/1.08,q]])
c1,c2=(380,40),(480,1250); a=cv2.imread('../vraie3d/pcote.png',-1); H,W=a.shape[0]*2,a.shape[1]*2; M=np.zeros((H,W),np.float32); ID=np.zeros((H,W),np.int32)
L=[('C',c1,(566,523),(577,586),(514,609),(503,546)),('B',c1,(592,630),(622,680),(571,720),(540,671)),('A',c1,(484,708),(520,773),(462,826),(432,762)),('A',c1,(655,735),(706,803),(636,851),(588,782)),('B',c1,(543,836),(581,887),(534,932),(498,880)),('A',c1,(632,921),(687,988),(616,1031),(565,966)),('B',c1,(484,998),(516,1031),(487,1060),(452,1022)),
('A',c2,(212,22),(272,65),(236,112),(180,68)),('A',c2,(305,203),(306,290),(240,290),(235,218)),('A',c2,(464,131),(432,202),(363,191),(394,133)),
('B',c2,(855,108),(876,143),(856,193),(827,143)),('B',c2,(795,213),(833,250),(793,293),(752,250)),('A',c2,(850,278),(880,318),(858,362),(817,323)),('A',c2,(722,290),(771,332),(727,370),(661,322)),('A',c2,(632,356),(690,400),(645,446),(594,405)),('B',c2,(793,387),(833,427),(799,468),(754,430)),('A',c2,(897,436),(944,492),(905,546),(860,482)),('B',c2,(535,449),(581,487),(527,529),(486,487)),('B',c2,(375,436),(400,462),(352,496),(328,455)),('A',c2,(431,514),(457,560),(394,624),(354,553)),('A',c2,(636,525),(659,552),(613,589),(575,550)),('A',c2,(735,561),(767,598),(718,629),(675,592)),('B',c2,(826,570),(848,602),(808,624),(784,608)),('B',c2,(500,597),(548,634),(506,663),(460,634)),('B',c2,(312,605),(356,638),(345,660),(303,628)),
('A',c2,(735,772),(769,830),(738,877),(702,830)),('B',c2,(452,793),(482,828),(458,850),(435,815)),('A',c2,(523,879),(566,922),(525,969),(479,915)),('A',c2,(685,929),(727,972),(682,1017),(635,972)),('A',c2,(805,887),(816,930),(810,966),(774,932)),('A',c2,(798,1024),(797,1065),(775,1103),(739,1068)),('B',c2,(690,1104),(725,1140),(700,1155),(676,1128)),('A',c2,(538,1033),(587,1065),(560,1111),(484,1060)),
('A',c2,(278,1221),(319,1290),(264,1331),(212,1262)),('A',c2,(530,1177),(595,1222),(545,1289),(496,1238)),('B',c2,(350,1158),(372,1190),(362,1236),(324,1180)),('A',c2,(657,1248),(699,1303),(660,1345),(606,1308))]
for i,(t,o,*p) in enumerate(L,1):
    D=np.float32(p)+np.float32(o)
    if t!='C': D=D.mean(0)+(D-D.mean(0))*1.04
    w=cv2.warpPerspective(T[t].astype(np.float32),cv2.getPerspectiveTransform(src,D),(W,H),flags=cv2.INTER_AREA if False else cv2.INTER_LINEAR)
    if i==7: w[:,:c1[0]+482]=0
    if i==len(L): yy,xx=np.mgrid[:H,:W]; w[(yy-c2[1])>1312-.14*((xx-c2[0])-606)]=0
    M=np.maximum(M,w); ID[cv2.dilate(w,np.ones((9,9)))>.3]=i
np.save('pcote_final.npy',cv2.GaussianBlur(M,(0,0),1.6)); np.save('pcote_id.npy',ID)
b=cv2.resize(a[:,:,:3],(W,H),interpolation=cv2.INTER_CUBIC); G=b.copy(); G[M>.5]=(70,190,255); cv2.imwrite('c.png',cv2.resize(np.hstack([b[40:2750,350:1600],G[40:2750,350:1600]]),None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA))
# relief fin du côté, motifs retirés ; et couleur
m=cv2.resize((a[:,:,3]>0).astype(np.uint8),(W,H),interpolation=0); k=cv2.dilate((ID>0).astype(np.uint8),np.ones((7,7),np.uint8)); r=cv2.inpaint(cv2.resize(b,(W//2,H//2),interpolation=cv2.INTER_AREA),cv2.resize(k,(W//2,H//2),interpolation=0),5,cv2.INPAINT_NS); r=np.where(m[:,:,None]>0,cv2.resize(r,(W,H),interpolation=cv2.INTER_CUBIC),0); cv2.imwrite('../vraie3d/pcotel.png',np.dstack([r,m*255]))
l=cv2.cvtColor(r.astype(np.float32)/255,cv2.COLOR_BGR2LAB)[:,:,0]; w=cv2.erode(m.astype(np.float32),np.ones((7,7))); B=lambda q,s: cv2.GaussianBlur(q*w,(0,0),s)/np.maximum(cv2.GaussianBlur(w,(0,0),s),1e-3)
d=B(l,2.6)-B(l,18); s=np.sqrt(B(d*d,100))+np.where(np.arange(H)[:,None]<1190,7.,1.5); d=np.clip(d/(1.6*s),-1,1)*cv2.erode(m.astype(np.float32),np.ones((21,21)))*(1-cv2.GaussianBlur(k.astype(np.float32),(0,0),3)*.9); np.save('pcote_detail.npy',d.astype(np.float32))
