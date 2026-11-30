/* ---------- transport du jeu en ligne (remplace le serveur PeerJS) ----------
   Les téléphones se trouvent grâce à Supabase Realtime (salon « bm:<code> »),
   puis se parlent en direct (WebRTC). Si le direct ne passe pas (réseau 4G
   strict…), les messages passent par Supabase (relais), regroupés 8 fois par seconde.
   Même interface que PeerJS : new BMPeer(id) · on('open'|'error'|'connection') ·
   connect(id) → conn · conn.on('open'|'data'|'close') · send · close · destroy. */
const BM_RT={url:'wss://ibzuosfgmxwdvnekvikn.supabase.co/realtime/v1/websocket',
  key:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlienVvc2ZnbXh3ZHZuZWt2aWtuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwNTIyMjEsImV4cCI6MjExMTYyODIyMX0.G7emgxE3T7VJHYSjh0dU4-mBHwIpb-K8tzMG16seghw',
  ice:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}],
  p2pWait:7000, alive:30000, ka:4000, flush:120};
class BMEm{ constructor(){ this._h={}; } on(e,f){ (this._h[e]=this._h[e]||[]).push(f); return this; }
  emit(e,...a){ (this._h[e]||[]).slice().forEach(f=>{ try{ f(...a); }catch(err){ console.warn(err); } }); } }
class BMConn extends BMEm{
  constructor(peer,rid,host){ super(); this.peer=peer; this.peerId=rid; this.host=host; this.mode='wait'; this.open=false; this.closed=false; this.buf=[]; this.iceQ=[]; this.pc=null; this.dc=null; this.last=Date.now(); this.sent=Date.now(); this.t0=Date.now(); }
  sig(k,d){ this.peer._sig(this.peerId,k,d); }
  startP2P(){
    const RTC=window.RTCPeerConnection; if(!RTC||window.__bmNoP2P){ this.toRelay(true); return; }
    let pc; try{ pc=new RTC({iceServers:BM_RT.ice}); }catch(e){ this.toRelay(true); return; }
    this.pc=pc; pc.onicecandidate=e=>{ if(e.candidate&&!this.closed) this.sig('ice',e.candidate.toJSON?e.candidate.toJSON():e.candidate); };
    pc.onconnectionstatechange=()=>{ const s=pc.connectionState; if((s==='failed'||s==='closed')&&!this.closed&&this.pc===pc) this.toRelay(true); };
    pc.ondatachannel=e=>this.useDc(e.channel);
    if(this.host){ this.useDc(pc.createDataChannel('g',{ordered:true}));
      pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>{ const d=pc.localDescription; this.sig('sdp',{type:d.type,sdp:d.sdp}); }).catch(()=>this.toRelay(true)); }
  }
  useDc(dc){ this.dc=dc;
    dc.onopen=()=>{ if(this.closed) return; if(this.mode==='wait'){ this.mode='p2p'; this.ready(); } };
    dc.onmessage=e=>{ let d; try{ d=JSON.parse(e.data); }catch(_){ return; } this.got(d); };
    dc.onclose=()=>{ if(!this.closed&&this.dc===dc&&this.mode==='p2p') this.toRelay(true); };
  }
  async onSig(k,d){
    if(k==='sdp'){ try{
        if(!this.pc) this.startP2P(); const pc=this.pc; if(!pc) return;
        await pc.setRemoteDescription(d); for(const c of this.iceQ.splice(0)) pc.addIceCandidate(c).catch(()=>{});
        if(d.type==='offer'){ const a=await pc.createAnswer(); await pc.setLocalDescription(a); const l=pc.localDescription; this.sig('sdp',{type:l.type,sdp:l.sdp}); }
      }catch(e){ this.toRelay(true); } }
    else if(k==='ice'){ if(this.pc&&this.pc.remoteDescription) this.pc.addIceCandidate(d).catch(()=>{}); else this.iceQ.push(d); }
    else if(k==='relay') this.toRelay(false);
    else if(k==='bye') this.drop();
  }
  toRelay(tell){ if(this.closed||this.mode==='relay') return; const was=this.mode; this.mode='relay';
    if(tell) this.sig('relay',1);
    const pc=this.pc; this.pc=null; this.dc=null; if(pc) setTimeout(()=>{ try{ pc.close(); }catch(e){} },300);
    if(was==='wait') this.ready(); }
  ready(){ const b=this.buf.splice(0); for(const d of b) this.send(d); if(!this.open){ this.open=true; this.emit('open'); } }
  got(d){ this.last=Date.now(); if(d&&d.__ka) return; if(!this.closed) this.emit('data',d); }
  send(d){ if(this.closed) return; this.sent=Date.now();
    if(this.mode==='p2p'&&this.dc&&this.dc.readyState==='open'){ try{ this.dc.send(JSON.stringify(d)); return; }catch(e){ this.toRelay(true); } }
    if(this.mode==='relay'){ this.peer._out.push([this.peerId,d]); return; }
    this.buf.push(d); }
  tick(now){ if(this.closed) return;
    if(this.mode==='wait'&&this.host&&now-this.t0>BM_RT.p2pWait) this.toRelay(true);
    if(this.mode==='wait'&&!this.host&&now-this.t0>BM_RT.p2pWait+2500) this.toRelay(true);
    if(this.open&&now-this.sent>BM_RT.ka) this.send({__ka:1});
    if(now-this.last>BM_RT.alive) this.drop(); }
  drop(){ if(this.closed) return; this.closed=true; const pc=this.pc; this.pc=null; this.dc=null; try{ if(pc) pc.close(); }catch(e){} this.peer._conns.delete(this.peerId); this.emit('close'); }
  close(){ if(this.closed) return; this.sig('bye',1); this.peer._flushNow(); this.drop(); }
}
class BMPeer extends BMEm{
  constructor(id){ super(); if(id&&typeof id==='object') id=null;
    this.host=!!id; this.id=id||('g'+Math.random().toString(36).slice(2,11)); this.s=Math.random().toString(36).slice(2,10);
    this.destroyed=false; this.disconnected=false; this._conns=new Map(); this._out=[]; this._ref=0; this._topics=new Map(); this._ws=null; this._hb=0; this._open=false; this._wait={};
    this._iv=setInterval(()=>this._tick(),BM_RT.flush); this._bye=()=>this.destroy(); window.addEventListener('pagehide',this._bye); this._connect();
  }
  _connect(){ if(this.destroyed) return; let ws;
    const url=(window.__bmRT||BM_RT.url)+'?apikey='+encodeURIComponent(BM_RT.key)+'&vsn=1.0.0';
    try{ ws=new WebSocket(url); }catch(e){ this._fail('network'); return; }
    this._ws=ws; this._up=false;
    ws.onopen=()=>{ if(this._ws!==ws) return; this._up=true; this._miss=0; for(const t of this._topics.keys()) this._join(t);
      if(!this.host&&!this._open){ this._open=true; this.emit('open',this.id); }
      if(this.host&&!this._topics.size) this._room(this.id,()=>this._claim()); };
    ws.onmessage=e=>{ let m; try{ m=JSON.parse(e.data); }catch(_){ return; } this._msg(m); };
    ws.onclose=()=>{ if(this._ws!==ws) return; this._ws=null; this._up=false; for(const t of this._topics.values()) t.ok=false;
      if(this.destroyed) return; if(!this._open){ this._fail('network'); return; } setTimeout(()=>this._connect(),1500); };
    ws.onerror=()=>{};
  }
  _fail(type){ if(this._open) return; this.emit('error',{type}); }
  _push(topic,event,payload){ const ws=this._ws; if(!ws||ws.readyState!==1) return null; const ref=String(++this._ref);
    try{ ws.send(JSON.stringify({topic,event,payload,ref,join_ref:topic==='phoenix'?undefined:(this._topics.get(topic)||{}).jr})); }catch(e){ return null; } return ref; }
  _room(rid,cb){ const topic='realtime:bm:'+rid; if(!this._topics.has(topic)) this._topics.set(topic,{ok:false,cbs:[],jr:null}); const t=this._topics.get(topic);
    if(t.ok){ cb&&cb(); return; } if(cb) t.cbs.push(cb); if(this._up&&!t.jr) this._join(topic); }
  _join(topic){ const t=this._topics.get(topic); const ref=String(++this._ref); t.jr=ref; t.ok=false; this._wait[ref]=topic;
    const ws=this._ws; if(!ws||ws.readyState!==1) return;
    ws.send(JSON.stringify({topic,event:'phx_join',ref,join_ref:ref,payload:{config:{broadcast:{self:false,ack:false},presence:{key:'',enabled:false},postgres_changes:[],private:false},access_token:BM_RT.key}})); }
  _msg(m){ const ev=m.event, topic=m.topic;
    if(ev==='phx_reply'){ if(topic==='phoenix'){ this._miss=0; return; } const tp=this._wait[m.ref]; if(!tp) return; delete this._wait[m.ref]; const t=this._topics.get(tp); if(!t) return;
      if(m.payload&&m.payload.status==='ok'){ t.ok=true; const cbs=t.cbs.splice(0); cbs.forEach(f=>{ try{ f(); }catch(e){ console.warn(e); } }); }
      else { t.jr=null; if(!this._open) this._fail('server-error'); else setTimeout(()=>{ if(!this.destroyed&&this._up&&!t.ok) this._join(tp); },2000); }
      return; }
    if((ev==='phx_error'||ev==='phx_close')&&this._topics.has(topic)){ const t=this._topics.get(topic); if(t.ok&&!this.destroyed){ t.ok=false; t.jr=null; setTimeout(()=>{ if(this._up&&!t.jr) this._join(topic); },1500); } return; }
    if(ev!=='broadcast'||!m.payload||m.payload.event!=='m') return;
    const d=m.payload.payload; if(!d||typeof d!=='object'||d.s===this.s) return;
    if(d.k==='R'){ if(Array.isArray(d.b)) for(const it of d.b){ if(Array.isArray(it)&&it[0]===this.id){ const c=this._conns.get(d.f); if(c) c.got(it[1]); } } return; }
    if(d.to!==this.id) return;
    if(d.k==='who'){ if(this.host&&this._open) this._sigRaw({k:'iam',to:this.id,f:this.id,w:d.s}); return; }
    if(d.k==='iam'){ if(d.w===this.s&&!this._open){ this._claimT=-1; this.destroy(); this.emit('error',{type:'unavailable-id'}); } return; }
    if(d.k==='hi'){ if(!this.host||!this._open) return; let c=this._conns.get(d.f);
      if(!c){ c=new BMConn(this,d.f,true); this._conns.set(d.f,c); this.emit('connection',c); this._sig(d.f,'hey',1); if(d.rtc) c.startP2P(); else c.toRelay(true); }
      else this._sig(d.f,'hey',1);
      return; }
    const c=this._conns.get(d.f); if(!c) return; c.last=Date.now();
    if(d.k==='hey'){ if(c._hey) return; c._hey=true; c.t0=Date.now(); if(!c.pc&&c.mode==='wait'&&window.RTCPeerConnection&&!window.__bmNoP2P) c.startP2P(); return; }
    c.onSig(d.k,d.d);
  }
  _sigRaw(o){ o.s=this.s; for(const [topic,t] of this._topics) if(t.ok) this._push(topic,'broadcast',{type:'broadcast',event:'m',payload:o}); }
  _sig(to,k,d){ this._sigRaw({k,to,f:this.id,d}); }
  _claim(){ this._sigRaw({k:'who',to:this.id,f:this.id}); this._claimT=Date.now(); }
  connect(rid){ const c=new BMConn(this,rid,false); this._conns.set(rid,c); let n=0;
    const hi=()=>{ if(c.closed||c._hey||this.destroyed) return; if(n++>=4){ this._conns.delete(rid); c.closed=true; this.emit('error',{type:'peer-unavailable'}); return; }
      this._sigRaw({k:'hi',to:rid,f:this.id,rtc:!!window.RTCPeerConnection&&!window.__bmNoP2P}); setTimeout(hi,1500); };
    this._room(rid,hi); return c; }
  _flushNow(){ if(!this._out.length) return; const all=this._out.splice(0); let b=[], sz=0;
    const go=()=>{ if(b.length) this._sigRaw({k:'R',f:this.id,b}); b=[]; sz=0; };
    for(const it of all){ const l=JSON.stringify(it[1]).length; if(sz+l>90000) go(); b.push(it); sz+=l; } go(); }
  _tick(){ if(this.destroyed) return; const now=Date.now();
    if(this._claimT>0&&now-this._claimT>1300){ this._claimT=0; if(!this._open){ this._open=true; this.emit('open',this.id); } }
    for(const c of Array.from(this._conns.values())) c.tick(now);
    this._flushNow();
    if(this._up&&now-(this._hbT||0)>25000){ this._hbT=now; if(++this._miss>2){ try{ this._ws.close(); }catch(e){} } else this._push('phoenix','heartbeat',{}); } }
  reconnect(){}
  destroy(){ if(this.destroyed) return; for(const c of Array.from(this._conns.values())) c.close(); this._flushNow(); this.destroyed=true; clearInterval(this._iv); window.removeEventListener('pagehide',this._bye);
    const ws=this._ws; this._ws=null; setTimeout(()=>{ try{ if(ws) ws.close(); }catch(e){} },250); }
}
/* une petite requête par jour : le projet Supabase gratuit reste actif (sinon il s'endort après 7 jours sans visite) */
setTimeout(()=>{ try{ if(/^(127\.|localhost)/.test(location.hostname)||window.__bmRT) return; const d=new Date().toISOString().slice(0,10);
  if(localStorage.getItem('blocsmahe-ping')===d) return; localStorage.setItem('blocsmahe-ping',d);
  fetch(BM_RT.url.replace('wss://','https://').replace('/realtime/v1/websocket','/rest/v1/rpc/bm_ping'),{method:'POST',headers:{apikey:BM_RT.key,Authorization:'Bearer '+BM_RT.key,'Content-Type':'application/json'},body:'{}'}).catch(()=>{}); }catch(e){} },4000);
