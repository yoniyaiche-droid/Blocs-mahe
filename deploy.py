#!/usr/bin/env python3
"""Publie une nouvelle version : python3 deploy.py chemin/vers/index.html "message"
Options (variables d'environnement) :
  BRANCH=nom      pousse sur cette branche au lieu de main (main = site en ligne)
  NOPUSH=1        prépare index.html + sw.js et fait le commit, sans pousser
  BUILDONLY=1     prépare seulement index.html + sw.js (ni commit ni push)
  CLAUDE_SESSION=lien   ajoute la ligne « Claude-Session: lien » au commit"""
import os,re,sys,time,subprocess
src,msg=sys.argv[1],(sys.argv[2] if len(sys.argv)>2 else 'Mise à jour')
h=open(src,encoding='utf-8').read()
old=open('index.html',encoding='utf-8').read()
tags=old[old.index('<link rel="manifest"'):old.index('<link rel="apple-touch-icon" href="icon-192.png">')+len('<link rel="apple-touch-icon" href="icon-192.png">')]+"\n"
build=str(int(time.time()))
upd='''<meta name="build" content="%s">
<script>(function(){var B="%s",ready=false;function ingame(){var h=document.getElementById("hud");return h&&h.classList.contains("on")}function go(){if(ingame()){setTimeout(go,3000);return}location.reload()}function chk(){if(ready||!navigator.onLine)return;fetch("index.html?c="+Date.now(),{cache:"no-store"}).then(function(r){return r.text()}).then(function(t){var m=t.match(/name="build" content="(\\d+)"/);if(m&&m[1]!==B){ready=true;if(navigator.serviceWorker)navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.update()})});go()}}).catch(function(){})}document.addEventListener("visibilitychange",function(){if(!document.hidden)chk()});setTimeout(chk,8000);setInterval(chk,600000)})();</script>
'''%(build,build)
i=h.index('<meta name="viewport"'); j=h.index('\n',i)+1
out=h[:j]+tags+upd+h[j:]
reg='<script>if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0){addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){});});}</script>\n'
k=out.rindex('</body>'); out=out[:k]+reg+out[k:]
open('index.html','w',encoding='utf-8').write(out)
s=open('sw.js',encoding='utf-8').read()
s=re.sub(r"const CACHE='[^']*'","const CACHE='blocs-mahe-"+build+"'",s); open('sw.js','w',encoding='utf-8').write(s)
if os.environ.get('BUILDONLY'):
    print('préparé (sans commit), build',build); sys.exit(0)
trail="\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
if os.environ.get('CLAUDE_SESSION'): trail+="\nClaude-Session: "+os.environ['CLAUDE_SESSION']
subprocess.run(['git','add','-A'],check=True)
subprocess.run(['git','commit','-q','-m',msg+trail],check=True)
if os.environ.get('NOPUSH'):
    print('commit fait (pas poussé), build',build); sys.exit(0)
br=os.environ.get('BRANCH','main')
for k in range(5):   # le réseau peut couper : on réessaie
    if subprocess.run(['git','-c','push.negotiate=true','push','-q','-u','origin','HEAD:'+br]).returncode==0: break
    if k==4: sys.exit('échec du push')
    time.sleep(2**(k+1))
print(('publié' if br=='main' else 'poussé sur '+br)+', build',build)
