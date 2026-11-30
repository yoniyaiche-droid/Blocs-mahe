// Faux serveur Supabase Realtime (protocole Phoenix vsn 1.0.0) pour les tests.
const {WebSocketServer}=require('/opt/npm-tools/node_modules/ws');
module.exports=function(port){
  const wss=new WebSocketServer({port}); const topics=new Map(); const stats={conn:0,bcast:0,deliv:0,bytes:0,joins:0,bad:0};
  wss.on('connection',(ws,req)=>{
    const u=new URL(req.url,'http://x'); if(u.pathname!=='/realtime/v1/websocket'||!u.searchParams.get('apikey')||u.searchParams.get('vsn')!=='1.0.0'){ stats.bad++; ws.close(); return; }
    stats.conn++; const mine=new Set();
    ws.on('message',raw=>{ let m; try{ m=JSON.parse(raw); }catch(e){ stats.bad++; return; }
      const {topic,event,payload,ref,join_ref}=m;
      if(topic==='phoenix'&&event==='heartbeat'){ ws.send(JSON.stringify({topic,event:'phx_reply',payload:{status:'ok',response:{}},ref})); return; }
      if(event==='phx_join'){ stats.joins++; if(!payload||!payload.config||payload.config.broadcast.self!==false){ stats.bad++; }
        if(!topics.has(topic)) topics.set(topic,new Set()); topics.get(topic).add(ws); mine.add(topic);
        ws.send(JSON.stringify({topic,event:'phx_reply',payload:{status:'ok',response:{postgres_changes:[]}},ref,join_ref}));
        ws.send(JSON.stringify({topic,event:'system',payload:{status:'ok',message:'joined',channel:topic},ref:null})); return; }
      if(event==='phx_leave'){ const s=topics.get(topic); if(s) s.delete(ws); mine.delete(topic); ws.send(JSON.stringify({topic,event:'phx_reply',payload:{status:'ok',response:{}},ref,join_ref})); return; }
      if(event==='broadcast'){ if(!mine.has(topic)||!payload||payload.type!=='broadcast'){ stats.bad++; return; } stats.bcast++; const out=JSON.stringify({topic,event:'broadcast',payload,ref:null}); stats.bytes+=out.length;
        for(const o of topics.get(topic)||[]) if(o!==ws&&o.readyState===1){ o.send(out); stats.deliv++; } return; }
      stats.bad++; });
    ws.on('close',()=>{ for(const t of mine){ const s=topics.get(t); if(s) s.delete(ws); } });
  });
  return {wss,stats,close:()=>wss.close(),kill:()=>{ for(const c of wss.clients) c.terminate(); }};
};
