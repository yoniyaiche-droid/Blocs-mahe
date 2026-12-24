s=open('/home/claude/blocs-mahe/dev/index.master.html',encoding='utf-8').read()
a=s.index('<script>\n'); b=s.rindex('</script>')
js=s[a:b]; i=js.rindex('})();')
hook="window.__t={ev:s=>eval(s),PWR:(typeof PWR!=='undefined'?PWR:null),pwrSet:(typeof pwrSet!=='undefined'?pwrSet:null),pwrCycle:(typeof pwrCycle!=='undefined'?pwrCycle:null),getR:()=>renderer,getPA:()=>PA,SPACE:(typeof SPACE!=='undefined'?SPACE:null),startGame,exitGame,P,cam,joy,keys,inp,getG:()=>G,getS:()=>S,TU,TUTO,tutoStart,tutoEnd,pauseMenu,getPause:()=>PAUSE,GAMES,MITEMS,VEH,MWPN,FRUITS,ALLY,MOON,ENG,PA:()=>PA,NET,netHost,netJoin,netSay,BMPeer:typeof BMPeer!=='undefined'?BMPeer:null,netOpenPanel,netSync,netPeers,netLive,netLeave,netClosePanel,netSuggest,showResult,switchTab,shareMenu,openChoice,closeChoice,getMode:()=>mode,BGM,getAC:()=>AC,HEROES,GFX,gfxApply,heroUse,refreshLobbyAvatar,bsNew,VC:(typeof VC!=='undefined'?VC:null),vcSet:(typeof vcSet!=='undefined'?vcSet:null),getCam:()=>camera,photoTake:(typeof photoTake!=='undefined'?photoTake:null),PH:(typeof PH!=='undefined'?PH:null),getPause:()=>PAUSE};\n;if(typeof PWR!=='undefined') PWR.test=1;if(!/tuto/.test((typeof location!=='undefined'&&location.search)||'')) Object.keys(GAMES).forEach(k=>{ S.tuto[k]=1; }); if(!/ez/.test(location.search)){ S.ez.cam=false; S.ez.aim=false; }"
open('/home/claude/browser/game_t.html','w',encoding='utf-8').write(s[:a]+js[:i]+hook+js[i:]+s[b:])
# « python3 mk.py min » : fabrique aussi game_min.html, compressé comme la version publiée (mêmes options que deploy.py)
import sys
if 'min' in sys.argv:
    import os,re,subprocess
    d=open('/home/claude/blocs-mahe/deploy.py',encoding='utf-8').read(); ns={'os':os,'subprocess':subprocess}
    exec(d[d.index('def esb('):d.index("n0=len(h)")],ns); t=open('/home/claude/browser/game_t.html',encoding='utf-8').read(); open('/home/claude/browser/game_min.html','w',encoding='utf-8').write(ns['compress'](t))
