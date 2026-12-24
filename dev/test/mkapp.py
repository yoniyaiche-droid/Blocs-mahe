import re,sys
s=open('/home/claude/blocs-mahe/dev/index.master.html',encoding='utf-8').read()
a=s.index('<script>\n')+len('<script>\n'); b=s.rindex('</script>')
js=s[a:b]
hook="window.__t={ev:s=>eval(s),PWR:(typeof PWR!=='undefined'?PWR:null),pwrSet:(typeof pwrSet!=='undefined'?pwrSet:null),staticMerge:(typeof staticMerge!=='undefined'?staticMerge:null),startGame,exitGame,P,cam,joy,keys,getG:()=>G,getS:()=>S,TU,TUTO,tutoStart,tutoEnd,pauseMenu,getPause:()=>PAUSE,lobby,renderShop,switchTab,BR_BY_ID,MB,GAMES,MITEMS,VEH,MWPN:(typeof MWPN!=='undefined'?MWPN:null),ENG:ENG,FRUITS:(typeof FRUITS!=='undefined'?FRUITS:null),ALLY:(typeof ALLY!=='undefined'?ALLY:null),MOON:(typeof MOON!=='undefined'?MOON:null),OBW,BRMUT,BENV,PET_BY_ID,RAR,sanitizeItem,newEgg,PAL,SLIME,HEROES,GFX,gfxApply,heroUse,getPA:()=>PA,BS_SP,bsNew,RC:(typeof RC_CHAMP!=='undefined'?{RC_CHAMP,RC_CIRC,RC_CARS,RC_HW}:null),addCoins,inp,SPACE:(typeof SPACE!=='undefined'?SPACE:null),SOLAR:(typeof SOLAR!=='undefined'?SOLAR:null)};\n;if(typeof PWR!=='undefined') PWR.test=1;if(!/tuto/.test((typeof location!=='undefined'&&location.search)||'')) Object.keys(GAMES).forEach(k=>{ S.tuto[k]=1; }); if(!globalThis.__EZ){ S.ez.cam=false; S.ez.aim=false; } if(!globalThis.__AB) S.mc.ab='never';"
i=js.rindex('})();')
js=js[:i]+hook+js[i:]
open('/home/claude/test/app.js','w',encoding='utf-8').write(js)
print(len(js))
