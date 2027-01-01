'use strict';
/* Deux services pour app.js.
   Atelier.sculpter : envoie les photos détourées à un serveur public gratuit (Hugging Face) et rend le modèle 3D (GLB).
   Atelier.cle      : clé Hugging Face facultative et gratuite. Calcul offert par jour (doc Hugging Face, ZeroGPU) : 2 min sans compte, 5 min avec un compte gratuit ;
                      TRELLIS réserve 120 s à chaque sculpture, TripoSG 90 s, TRELLIS.2 240 s : lui n'est donc possible qu'avec une clé.
   Atelier.reserve  : « Mes modèles », gardés sur le téléphone (IndexedDB).
   Les serveurs sont des pages Gradio : on suit le même dialogue que leur propre page (config, upload, queue/join, queue/data). */
const Atelier = (() => {
  const SERVEURS = {
    trellis2: { adresse: 'https://microsoft-trellis-2.hf.space', reserve: 240, image: { cote: 1024, marge: 0, fond: '#000' } },            // une photo, le plus fin ; seulement avec une clé
    trellis: { adresse: 'https://trellis-community-trellis.hf.space', reserve: 120, image: { cote: 518, marge: 0.1, fond: '#000' } },      // plusieurs photos, modèle en couleurs
    triposg: { adresse: 'https://vast-ai-triposg.hf.space', reserve: 90, image: { cote: 1024, marge: 0.1, fond: '#fff' } }               // une photo, sans couleurs : sert de secours
  };
  const pause = (ms, signal) => new Promise((ok, non) => { const m = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(m); non(new Error('annulé')); }, { once: true }); });
  class Panne extends Error { constructor(texte, reste = Infinity) { super(texte); this.reste = reste; } }      // reste : secondes de calcul gratuit encore disponibles

  /* ---------- la clé, gardée sur le téléphone, envoyée seulement à Hugging Face ---------- */
  const cle = {
    lire() { try { return localStorage.getItem('image3d-cle') || ''; } catch (e) { return ''; } },
    poser(c) { if (c) localStorage.setItem('image3d-cle', c); else localStorage.removeItem('image3d-cle'); },
    async verifier(c) {                          // vrai, faux, ou null si Hugging Face ne répond pas
      try { const r = await fetch('https://huggingface.co/api/whoami-v2', { headers: { Authorization: 'Bearer ' + c } }); return r.ok ? true : r.status === 401 || r.status === 403 ? false : null; } catch (e) { return null; }
    }
  };
  const acces = () => cle.lire() ? { Authorization: 'Bearer ' + cle.lire() } : {};

  /* une requête qui n'aboutit pas ne doit jamais bloquer l'application : tout est limité dans le temps */
  const borner = (promesse, ms) => { let m; return Promise.race([promesse, new Promise((_, non) => { m = setTimeout(() => non(new Panne('pas de réponse')), ms); })]).finally(() => clearTimeout(m)); };
  async function demander(url, options, signal, ms) {
    const c = new AbortController(), stop = () => c.abort(); signal?.addEventListener('abort', stop, { once: true }); if (signal?.aborted) stop();
    try { return await borner(fetch(url, { ...options, signal: c.signal }), ms); } catch (e) { stop(); throw e; }
  }

  async function ouvrir(adresse, signal) {
    let c = null;
    for (let essai = 0; !c; essai++) {
      try { const r = await demander(adresse + '/config', {}, signal, 15000); if (r.ok) c = await borner(r.json(), 15000); else if (essai > 1) throw new Panne(`serveur absent (${r.status})`); }
      catch (e) { if (signal?.aborted || essai > 1 || /absent/.test(e.message)) throw e; }
      if (!c) await pause(3000, signal);
    }
    const racine = adresse + (c.api_prefix || ''), session = Array.from(crypto.getRandomValues(new Uint8Array(10)), x => (x % 36).toString(36)).join('');
    const poster = async (chemin, corps, entetes) => { const r = await demander(racine + chemin, { method: 'POST', body: corps, headers: { ...entetes, ...acces() } }, signal, 90000); if (!r.ok) throw new Panne(`refus du serveur (${r.status})`); return borner(r.json(), 15000); };
    return {
      c, racine, fonction: nom => c.dependencies.find(d => d.api_name === nom),
      async deposer(blob, nom) {
        const f = new FormData(); f.append('files', blob, nom); const [path] = await poster('/upload', f);
        return { path, orig_name: nom, size: blob.size, mime_type: blob.type, meta: { _type: 'gradio.FileData' } };
      },
      async appeler(dep, data, suivre = () => { }) {
        const { event_id: id } = await poster('/queue/join', JSON.stringify({ data, event_data: null, fn_index: dep.id, trigger_id: dep.targets?.[0]?.[0] ?? null, session_hash: session }), { 'Content-Type': 'application/json' });
        const r = await demander(`${racine}/queue/data?session_hash=${session}`, { headers: { Accept: 'text/event-stream', ...acces() } }, signal, 40000); if (!r.ok) throw new Panne(`suivi refusé (${r.status})`);
        const l = r.body.getReader(), code = new TextDecoder(); let t = '';
        try {
          for (let m = await borner(l.read(), 60000); !m.done; m = await borner(l.read(), 60000)) {      // le serveur donne un signe de vie toutes les 15 s
            t += code.decode(m.value, { stream: true }); const blocs = t.split(/\r?\n\r?\n/); t = blocs.pop();
            for (const b of blocs) {
              if (!b.startsWith('data:')) continue; const e = JSON.parse(b.slice(5)); if (e.event_id && e.event_id !== id) continue;
              if (e.msg === 'estimation') suivre('attente', e.rank ?? 0, e.rank_eta); else if (e.msg === 'process_starts') suivre('calcul', 0, e.eta);
              else if (e.msg === 'process_completed') { if (e.success === false || e.output?.error) throw lirePanne(e.output?.error, e.output?.title || e.title); return e.output.data; }
              else if (e.msg === 'unexpected_error' || e.msg === 'server_stopped') throw new Panne(e.message || e.msg);
            }
          }
        } finally { l.cancel().catch(() => { /* déjà fermé */ }); }
        throw new Panne('réponse interrompue');
      }
    };
  }
  function lirePanne(texte, titre) {
    const t = `${titre || ''} ${texte || ''}`; if (!/quota/i.test(t)) return new Panne(t.trim() || 'le calcul a échoué');
    const h = t.match(/(\d+):(\d\d):(\d\d)/), m = h ? 60 * h[1] + +h[2] : 0, reste = +(t.match(/vs\.? (\d+)s? left/) || [])[1] || 0;      // « 0:00:00 » : le serveur ne sait pas
    return new Panne(`Le calcul gratuit du jour est épuisé. Réessaie ${m ? `dans ${m < 60 ? m + 1 + ' min' : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`}` : 'demain'}${cle.lire() ? '' : ', ou ajoute une clé gratuite dans Pièce'}.`, reste);
  }
  async function telecharger(s, f, suivre, signal) {
    const r = await demander(`${s.racine}/file=${f.path}`, { headers: acces() }, signal, 60000); if (!r.ok) throw new Panne(`modèle introuvable (${r.status})`);
    const total = +r.headers.get('content-length') || f.size || 0, l = r.body.getReader(), m = []; let n = 0;
    for (let p = await borner(l.read(), 40000); !p.done; p = await borner(l.read(), 40000)) { m.push(p.value); n += p.value.length; suivre('fichier', total ? Math.min(1, n / total) : 0); }
    return new Blob(m, { type: 'model/gltf-binary' });
  }
  const fichier = o => [...o].reverse().map(x => x && (x.path ? x : x.value)).find(x => x?.path && /\.glb$/i.test(x.path));
  const graine = () => Math.floor(Math.random() * 2147483646);

  const METHODES = {
    async trellis2(s, images, suivre) {
      const g = s.fonction('generate_glb'), debut = s.fonction('start_session'); if (!g || !debut || g.inputs.length !== 17) throw new Panne('le serveur a changé');
      await s.appeler(debut, []); return s.appeler(g, [await s.deposer(images[0], 'vue1.png'), graine(), '1024', 7.5, 0.7, 12, 5, 7.5, 0.5, 12, 3, 1, 0, 12, 3, 500000, 2048], suivre);
    },
    async trellis(s, images, suivre) {
      const g = s.fonction('generate_and_extract_glb'), debut = s.fonction('start_session'); if (!g || !debut || g.inputs.length !== 11) throw new Panne('le serveur a changé');
      await s.appeler(debut, []);                // crée son dossier de travail pour cette session
      const f = await Promise.all(images.map((b, i) => s.deposer(b, `vue${i + 1}.png`))), plusieurs = f.length > 1;
      if (plusieurs) {                           // « plusieurs photos » est un état de leur page, posé quand on y ouvre cet onglet
        const noms = new Map(s.c.components.map(x => [x.id, x.props?.label])), onglet = s.c.dependencies.find(d => d.outputs.includes(g.inputs[2]) && d.targets.some(([c, e]) => e === 'select' && /multiple/i.test(noms.get(c))));
        if (!onglet) throw new Panne('le serveur a changé'); await s.appeler(onglet, []);
      }
      return s.appeler(g, [plusieurs ? null : f[0], plusieurs ? f.map(image => ({ image, caption: null })) : [], null, graine(), 7.5, 20, 3, 20, 'stochastic', 0.92, 2048], suivre);
    },
    async triposg(s, images, suivre) {
      const g = s.fonction('image_to_3d'), debut = s.fonction('start_session'); if (!g || !debut || g.inputs.length !== 6) throw new Panne('le serveur a changé');
      await s.appeler(debut, []); return s.appeler(g, [await s.deposer(images[0], 'vue1.png'), graine(), 50, 7, true, 120000], suivre);
    }
  };
  /* nombre : combien de photos ; preparer(reglages) rend les images (PNG) au format voulu par un serveur, la photo de face en premier ; suivre(etape, valeur, secondes) */
  async function sculpter({ preparer, suivre, signal, nombre = 1 }) {
    let panne = null;
    for (const nom of cle.lire() && nombre === 1 ? ['trellis2', 'trellis', 'triposg'] : ['trellis', 'triposg']) {
      if (panne && panne.reste < SERVEURS[nom].reserve) throw panne;
      try {
        suivre('connexion', 0); const { adresse, image } = SERVEURS[nom], images = await preparer(image), s = await ouvrir(adresse, signal); suivre('envoi', 0); const f = fichier(await METHODES[nom](s, images, suivre));
        if (!f) throw new Panne('pas de modèle dans la réponse'); return { blob: await telecharger(s, f, suivre, signal), serveur: nom };
      } catch (e) { if (signal?.aborted) throw e; console.warn(nom, e); panne = e; }
    }
    if (Number.isFinite(panne.reste)) throw panne;
    throw new Panne(navigator.onLine === false ? 'Pas de connexion Internet.' : `Les serveurs gratuits ne répondent pas pour le moment. Réessaie dans quelques minutes. (${panne.message})`);
  }

  /* ---------- Mes modèles ---------- */
  let base = null;
  const ouvrirBase = () => base ||= new Promise((ok, non) => { const r = indexedDB.open('image3d-modeles', 1); r.onupgradeneeded = () => r.result.createObjectStore('modeles', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; non(r.error); }; });
  const faire = async (mode, f) => { const b = await ouvrirBase(); return new Promise((ok, non) => { const t = b.transaction('modeles', mode), r = f(t.objectStore('modeles')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => non(t.error); }); };
  const reserve = {
    lister: async () => (await faire('readonly', s => s.getAll())).sort((a, b) => b.id - a.id),
    garder: m => faire('readwrite', s => s.put(m)), effacer: id => faire('readwrite', s => s.delete(id))
  };
  return { SERVEURS, sculpter, cle, reserve };
})();
