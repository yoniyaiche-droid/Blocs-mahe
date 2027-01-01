# TripoSG sur processeur : sg.py NOM PAS JETONS GUIDAGE GRAINE -> latents
import sys,time,torch,numpy as np; sys.path.insert(0,'TripoSG')
from PIL import Image
from transformers import Dinov2Model,BitImageProcessor
from triposg.models.transformers import TripoSGDiTModel
from triposg.schedulers import RectifiedFlowScheduler
from diffusers.models.modeling_utils import ModelMixin
torch.set_num_threads(4); torch.set_grad_enabled(False)
noms,pas,jet,cfg,gr=sys.argv[1].split(','),int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),int(sys.argv[5]); W='poids/triposg/'; PART=float(sys.argv[6]) if len(sys.argv)>6 else 1.; SUF=f'_g{int(PART*100)}' if PART<1 else ''; T=torch.bfloat16
t=time.time(); P=BitImageProcessor.from_pretrained(W+'feature_extractor_dinov2'); D=Dinov2Model.from_pretrained(W+'image_encoder_dinov2',torch_dtype=T).eval(); X=TripoSGDiTModel.from_pretrained(W+'transformer',torch_dtype=T,low_cpu_mem_usage=True).eval(); print('chargé',round(time.time()-t,1),flush=True)
for n in noms:
    a=np.array(Image.open(f'{n}.png').convert('RGBA')).astype(np.float32)/255; y,x=np.where(a[:,:,3]>0); a=a[y.min():y.max()+1,x.min():x.max()+1]; a=a[:,:,:3]*a[:,:,3:]+1-a[:,:,3:]
    h,w=a.shape[:2]; p=int(max(h,w)*.1); S=max(h,w)+2*p; q=np.ones((S,S,3),np.float32); q[(S-h)//2:(S-h)//2+h,(S-w)//2:(S-w)//2+w]=a; im=Image.fromarray((q*255).astype(np.uint8)); im.save(f'{n}_entree.png')
    t=time.time(); e=D(P(im,return_tensors='pt').pixel_values.to(T)).last_hidden_state; e=torch.cat([torch.zeros_like(e),e]); t1=time.time()-t
    sch=RectifiedFlowScheduler.from_pretrained(W+'scheduler'); sch.set_timesteps(pas); z=torch.randn((1,jet,64),generator=torch.Generator().manual_seed(gr)); t=time.time()
    for i,s in enumerate(sch.timesteps):
        if i<PART*pas: u,c=X(torch.cat([z]*2).to(T),s.expand(2),encoder_hidden_states=e,return_dict=False)[0].float().chunk(2); v=u+cfg*(c-u)
        else: v=X(z.to(T),s.expand(1),encoder_hidden_states=e[1:],return_dict=False)[0].float()
        z=sch.step(v,s,z,return_dict=False)[0]
        if i==0: print(n,'vision',round(t1,1),'un pas',round(time.time()-t,1),flush=True)
    print(n,'sculpture',round(time.time()-t,1),'s',flush=True); torch.save(z,f'{n}_{pas}_{jet}{SUF}.pt')
