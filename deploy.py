#!/usr/bin/env python3
"""Publie une nouvelle version : python3 deploy.py chemin/vers/index.html "message"
Options (variables d'environnement) :
  BRANCH=nom      pousse sur cette branche au lieu de main (main = site en ligne)
  NOPUSH=1        prépare index.html + sw.js et fait le commit, sans pousser
  BUILDONLY=1     prépare seulement index.html + sw.js (ni commit ni push)
  NOMIN=1         ne compresse pas le code (pour chercher une panne)
  CLAUDE_SESSION=lien   ajoute la ligne « Claude-Session: lien » au commit
Le code est compressé avec esbuild (npx, version fixée) ; s'il manque, la version
non compressée est publiée. version.txt sert à savoir s'il y a une mise à jour."""
import glob,hashlib,os,re,sys,time,subprocess
src,msg=sys.argv[1],(sys.argv[2] if len(sys.argv)>2 else 'Mise à jour')
h=open(src,encoding='utf-8').read()
old=open('index.html',encoding='utf-8').read()
tags=old[old.index('<link rel="manifest"'):old.index('<link rel="apple-touch-icon" href="icon-192.png">')+len('<link rel="apple-touch-icon" href="icon-192.png">')]+"\n"
build=str(int(time.time()))
SITE='https://blocs-mahe.vercel.app/'
OG='<meta name="description" content="20 mini-jeux 3D gratuits pour enfants, sans pub ni achat : Monde de Blocs, courses, foot, luge, musique, pizzeria…">\n'+''.join('<meta property="og:%s" content="%s">\n'%kv for kv in [
  ('type','website'),('site_name','Blocs Mahé'),('locale','fr_FR'),('title','Blocs Mahé : 20 jeux 3D gratuits'),('description','Construis, cours, glisse, cuisine et joue de la musique, seul ou avec tes copains !'),
  ('url',SITE),('image',SITE+'img/partage.jpg'),('image:width','1200'),('image:height','630')])+'<meta name="twitter:card" content="summary_large_image">\n'
def esb(code,loader):
    """compresse avec esbuild ; renvoie None si l'outil manque ou échoue"""
    cmd=(os.environ['ESBUILD'].split() if os.environ.get('ESBUILD') else ['npx','--yes','esbuild@0.25.0'])+['--loader='+loader,'--minify','--target='+('es2018' if loader=='js' else 'chrome80,safari13'),'--charset=utf8','--legal-comments=none','--log-level=error']
    try:
        q=subprocess.run(cmd,input=code.encode('utf-8'),capture_output=True,timeout=120)
        if q.returncode==0 and len(q.stdout)>len(code)*0.3: return q.stdout.decode('utf-8').strip()
        print('esbuild :',q.stderr.decode('utf-8','replace')[:400])
    except Exception as e: print('esbuild absent :',e)
    return None
def compress(t):
    a=t.index('<script>\n'); b=t.rindex('</script>'); js=esb(t[a+9:b],'js')
    if not js or '</script' in js: print('⚠️ code publié sans compression'); return t
    t=t[:a+8]+js+t[b:]; a=t.index('<style>')+7; b=t.index('</style>'); css=esb(t[a:b],'css')
    if css: t=t[:a]+css+t[b:]
    return t
n0=len(h)
if not os.environ.get('NOMIN'): h=compress(h); print('taille du code : %d ko → %d ko'%(n0/1024,len(h)/1024))
upd='''<meta name="build" content="%s">
<script>(function(){var B="%s",ready=false;function ingame(){var h=document.getElementById("hud");return h&&h.classList.contains("on")}function go(){if(ingame()){setTimeout(go,3000);return}location.reload()}function chk(){if(ready||!navigator.onLine)return;fetch("version.txt?c="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.text():""}).then(function(t){var m=t.match(/^(\\d{9,})\\s*$/);if(m&&m[1]!==B){ready=true;if(navigator.serviceWorker)navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.update()})});go()}}).catch(function(){})}document.addEventListener("visibilitychange",function(){if(!document.hidden)chk()});setTimeout(chk,8000);setInterval(chk,600000)})();</script>
'''%(build,build)
i=h.index('<meta name="viewport"'); j=h.index('\n',i)+1
out=h[:j]+tags+OG+upd+h[j:]
reg='<script>if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0){addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){});navigator.serviceWorker.ready.then(function(r){setTimeout(function(){var c=navigator.connection;if(r.active&&!(c&&c.saveData))r.active.postMessage("images")},7000)}).catch(function(){});});}</script>\n'
k=out.rindex('</body>'); out=out[:k]+reg+out[k:]
open('index.html','w',encoding='utf-8').write(out)
s=open('sw.js',encoding='utf-8').read()
s=re.sub(r"const CACHE='[^']*'","const CACHE='blocs-mahe-"+build+"'",s)
# fichiers qui changent rarement : cache à part, renouvelé seulement si leur contenu change
imgs=sorted(f for f in glob.glob('img/*.webp') if not re.match(r'ecran|large',os.path.basename(f)))
fx=hashlib.sha1(b''.join(open(f,'rb').read() for f in ['three.min.js','baloo2.woff2','icon-192.png','icon-512.png']+imgs)).hexdigest()[:10]
s=re.sub(r"const FIXE='[^']*'","const FIXE='blocs-mahe-fixe-"+fx+"'",s); s=re.sub(r"const IMGS=\[[^\]]*\]","const IMGS=["+','.join("'./"+f+"'" for f in imgs)+"]",s)
open('sw.js','w',encoding='utf-8').write(s); open('version.txt','w').write(build+'\n')
if os.environ.get('BUILDONLY'):
    print('préparé (sans commit), build',build); sys.exit(0)
trail="\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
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
