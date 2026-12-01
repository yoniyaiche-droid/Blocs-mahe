/* =========================================================
   32. Monde de Blocs : drones sans limite (batterie infinie,
       aussi loin et aussi haut qu'on veut, le monde se charge
       autour du drone) et soucoupe volante jusqu'à l'espace
   ========================================================= */
{ const M=GAMES.mc;
  // point suivi par le chargement du monde et le ciel : le drone quand on le pilote, sinon le joueur
  M.focus=function(){ const d=this.piloting&&this.dr; return d&&Number.isFinite(d.x)?d:P; };
  // soucoupe : se poser sur la Lune, une planète ou la station (bienvenue, missions, fait à apprendre)
  { const du=M.driveUfo; M.driveUfo=function(v,K,dt){ const air0=v.air, r=du.apply(this,arguments);
      if(air0&&!v.air&&v.y>250){ const moon=this.moonTop(v.x,v.z,v.y)!==null, B=moon?SPACE[0]:this.bodyAt(v.x,v.z,v.y+0.1);
        if(B){ sfx('cp'); banner(B.ic+' Bienvenue '+(B.sur||((B.station?'à la ':'sur la ')+B.n))+' !'+(B.grav<0.7?' La gravité est faible : saute !':''));
          if(moon){ S.mc.st.moon=1; this.evt('moon'); } else S.mc.st['v_'+B.id]=1;
          if(B.fact&&this.time>(this.factT||0)){ this.factT=this.time+8; setTimeout(()=>{ if(G&&G.id==='mc') banner('💡 '+B.fact); },2800); }
          this.dirtySave=true; } }
      if(!this.ufoSpace&&(this.spaceK||0)>0.9){ this.ufoSpace=1; banner('🛸 Tu es dans l\'espace en soucoupe ! 🌌 Système solaire pour voyager'); }
      return r; }; }
  // descendre de la soucoupe posée sur un astre : on reste dessus (pas de chute vers la Terre)
  { const ex=M.exitVehicle; M.exitVehicle=function(force){ const v=this.ride;
      const B=v&&v.type==='ufo'&&v.y>250?(this.moonTop(v.x,v.z,v.y+0.1)!==null?SPACE[0]:this.bodyAt(v.x,v.z,v.y+0.1)):null, air=v&&v.air;
      const r=ex.apply(this,arguments); if(r!==false&&B&&!air){ P.x=v.x+3; P.z=v.z; P.y=B.y; P.vx=P.vy=P.vz=0; } return r; }; }
}
