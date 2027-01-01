# décodage : sgd.py FICHIER.pt SORTIE.stl RESOLUTION
import sys,time,torch,numpy as np,trimesh; sys.path.insert(0,'TripoSG')
from skimage import measure
from triposg.models.autoencoders import TripoSGVAEModel
torch.set_num_threads(4); torch.set_grad_enabled(False); T=torch.bfloat16; V=TripoSGVAEModel.from_pretrained('poids/triposg/vae').eval().float(); V.decoder.to(T)
for f,s in zip(sys.argv[1].split(','),sys.argv[2].split(',')):
    N=int(sys.argv[3]); z=torch.load(f).float(); t=time.time(); h=V.post_quant(z); kv=None; B=1.005
    def champ(p):
        global kv; r=[]
        for i in range(0,len(p),60000): o,kv=V.decoder(h.to(T),V.embedder(p[None,i:i+60000]).to(T),kv); r.append(o.float().reshape(-1))
        return torch.cat(r).numpy()
    n0=N//4+1; c=np.linspace(-B,B,N+1,dtype=np.float32); g=np.stack(np.meshgrid(c[::4],c[::4],c[::4],indexing='ij'),-1).reshape(-1,3); d=champ(torch.from_numpy(g)).reshape(n0,n0,n0); t1=time.time()-t; print('grille',round(t1,1),flush=True)
    import scipy.ndimage as nd
    plein=nd.zoom(d,(N+1)/n0,order=1,grid_mode=False) if False else nd.map_coordinates(d,np.meshgrid(*[np.arange(N+1)/4]*3,indexing='ij'),order=1).astype(np.float32)
    G=plein; sg=G>0                                     # raffinement : seulement les points au bord de la surface estimée
    fait=np.zeros(G.shape,bool); fait[::4,::4,::4]=True; total=0
    for tour in range(4):
        sg=G>0; b=np.zeros(G.shape,bool)
        for a in range(3):
            x=[slice(None)]*3; y=[slice(None)]*3; x[a]=slice(1,None); y[a]=slice(None,-1); e=sg[tuple(x)]!=sg[tuple(y)]; b[tuple(x)]|=e; b[tuple(y)]|=e
        ix=np.argwhere(b&~fait); total+=len(ix)
        if not len(ix): break
        G[tuple(ix.T)]=champ(torch.from_numpy(c[ix])); fait[tuple(ix.T)]=True; print('tour',tour,len(ix),round(time.time()-t,1),flush=True)
    plein=G; ix=range(total)
    v,fa,_,_=measure.marching_cubes(plein,0.); v=v/N*2*B-B; M=trimesh.Trimesh(v,fa); M=max(M.split(only_watertight=False),key=lambda q:len(q.faces)); 
    if M.volume<0: M.invert()
    M.export(s); print(s,'décodage',round(t1,1),round(time.time()-t,1),'s',len(ix),'points',M.extents.round(2),len(M.faces),M.is_watertight,flush=True)
