const PROXY = "https://kusvezfhaioqvnevjfrw.supabase.co/functions/v1/ia";
const SUPABASE_PUBLIC_KEY = "sb_publishable_9OTvDrvO5bmEPT-sl3AjaA_5NEV4-uG";
const SRC = "https://datasets-server.huggingface.co/rows?dataset=louisbrulenaudet/code-civil&config=default&split=train&length=100&offset=";
const METIERS = {
 "Notaire":{icone:"⚖️",desc:"Famille, patrimoine, actes et transmission.",cats:[
  ["Successions et héritages",720,892,"Dévolution successorale, héritiers et partage"],
  ["Donations et testaments",893,1100,"Transmettre ou organiser son patrimoine"],
  ["Contrats de mariage",1387,1581,"Régimes matrimoniaux et communauté"],
  ["Ventes immobilières",1582,1701,"Règles générales de la vente"],
  ["Prêts et garanties",1874,1914,"Prêt, cautionnement et sûretés"]
 ]},
 "Avocat":{icone:"⚖️",desc:"Famille, contrats, responsabilité et litiges.",cats:[
  ["Divorce et séparation",229,309,"Les différentes formes de divorce et leurs effets"],
  ["Filiation et autorité parentale",310,387,"Filiation, droits et devoirs parentaux"],
  ["Contrats et obligations",1100,1231,"Formation, exécution et effets des contrats"],
  ["Responsabilité civile",1240,1254,"Dommages, faute et réparation"],
  ["Propriété et possession",544,636,"Droit de propriété et démembrement"]
 ]},
 "Agent immobilier":{icone:"🏠",desc:"Transactions, propriété, voisinage et location.",cats:[
  ["Propriété immobilière",544,577,"Attributs et limites du droit de propriété"],
  ["Usufruit et usage",578,636,"Droits sur le bien d'autrui"],
  ["Servitudes et voisinage",637,710,"Passage, écoulement et relations entre fonds"],
  ["Vente immobilière",1582,1701,"Règles civiles de la vente"],
  ["Baux et location",1708,1762,"Louage de choses et obligations des parties"]
 ]},
 "Travail social":{icone:"🤝",desc:"Protection des personnes, famille et vulnérabilité.",cats:[
  ["Filiation",310,342,"Établissement et contestation de la filiation"],
  ["Autorité parentale",371,387,"Exercice et protection de l'enfant"],
  ["Minorité et tutelle",388,413,"Administration légale et tutelle des mineurs"],
  ["Protection des majeurs",414,515,"Sauvegarde, curatelle et tutelle"],
  ["Obligations alimentaires",205,211,"Obligations entre membres de la famille"]
 ]},
 "Entrepreneur":{icone:"💼",desc:"Contrats, responsabilité, mandat et financement.",cats:[
  ["Contrats commerciaux (droit civil)",1100,1231,"Règles civiles générales des contrats"],
  ["Responsabilité civile",1240,1254,"Réparation des dommages"],
  ["Sociétés civiles",1832,1873,"Constitution et fonctionnement des sociétés"],
  ["Mandat et représentation",1984,2010,"Agir au nom et pour le compte d'autrui"],
  ["Prêts",1874,1914,"Prêt à usage et prêt de consommation"]
 ]},
 "Banque et assurance":{icone:"🏦",desc:"Crédit, garanties, paiement et obligations.",cats:[
  ["Prêt",1874,1914,"Prêt à usage et prêt de consommation"],
  ["Cautionnement",2288,2320,"Engagement d'une caution"],
  ["Paiement",1342,1346,"Exécution de l'obligation"],
  ["Contrats et obligations",1100,1231,"Naissance et exécution des obligations"],
  ["Responsabilité civile",1240,1254,"Responsabilité et réparation"]
 ]},
 "Gestionnaire de patrimoine":{icone:"📊",desc:"Patrimoine familial, propriété et transmission.",cats:[
  ["Régimes matrimoniaux",1387,1581,"Organisation patrimoniale du couple"],
  ["Successions",720,892,"Transmission du patrimoine"],
  ["Donations et testaments",893,1100,"Libéralités et dernières volontés"],
  ["Usufruit et nue-propriété",578,636,"Démembrement de propriété"],
  ["Vente",1582,1701,"Cession de biens"]
 ]},
 "Commissaire de justice":{icone:"📜",desc:"Obligations, preuves, exécution et responsabilité.",cats:[
  ["Preuve des obligations",1353,1386,"Charge et modes de preuve"],
  ["Paiement et exécution",1342,1346,"Exécution des obligations"],
  ["Responsabilité civile",1240,1254,"Dommages et réparation"],
  ["Contrats",1100,1231,"Obligations contractuelles"],
  ["Propriété et possession",544,636,"Droits réels et possession"]
 ]}
};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const texteBrut = s => String(s ?? "").replace(/&gt;|&#62;|&#x3e;/gi, "›").replace(/&lt;|&#60;|&#x3c;/gi, "‹").replace(/&amp;/gi, "&");
function markdownHTML(source) {
  const brut = String(source ?? "").replace(/\\\\/g, "\n").replace(/\\\r?\n/g, "\n").replace(/\\([*_`])/g, "$1");
  const lignes = brut.split(/\r?\n/); let html = "", liste = [];
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/`([^`]+)`/g, "<code>$1</code>");
  const fermer = () => { if (liste.length) { html += "<ul>" + liste.map(x => "<li>" + inline(x) + "</li>").join("") + "</ul>"; liste = []; } };
  for (const ligne of lignes) { const puce = ligne.match(/^\s*[-*]\s+(.+)/); if (puce) { liste.push(puce[1]); continue; } fermer(); if (!ligne.trim()) continue; const titre = ligne.match(/^\s*#{1,3}\s+(.+)/); html += titre ? "<h4>" + inline(titre[1]) + "</h4>" : "<p>" + inline(ligne) + "</p>"; }
  fermer(); return html;
}
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
let ARTS = [];
let chargementArticles = null;
let articlesCharges = false;
let TOTAL_REFERENCES = 0;

async function page(o) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(SRC + o);
    if (r.ok) return r.json();
    await new Promise(ok => setTimeout(ok, 3000 * (i + 1)));
  }
  throw new Error("téléchargement impossible, réessaie plus tard");
}
function extraireTexteCompletArticle(a) {
  // Le champ HTML conserve la structure officielle des alinéas ; le champ texte sert de secours.
  if (typeof a.texteHtml !== "string" || !a.texteHtml.trim()) return String(a.texte || "");
  const doc = new DOMParser().parseFromString(a.texteHtml, "text/html");
  doc.querySelectorAll("br").forEach(el => el.replaceWith(document.createTextNode("\n")));
  doc.querySelectorAll("p, li, div").forEach(el => {
    el.prepend(document.createTextNode("\n"));
    el.append(document.createTextNode("\n"));
  });
  const texte = (doc.body.textContent || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return texte || String(a.texte || "");
}
async function charger() {
  // Nouvelle clé pour ne pas réutiliser l'ancien cache qui ne gardait que le texte brut.
  const cache = await caches.open("code-civil-data-v3");
  const hit = await cache.match("articles.json");
  if (hit) { const data = await hit.json(); ARTS = data; TOTAL_REFERENCES = data.length; articlesCharges = true; return data; }
  const all = [];
  const ajouter = d => { for (const { row: a } of d.rows) if (a.etat === "VIGUEUR") all.push({num:a.num,texte:extraireTexteCompletArticle(a),id:a.id,ou:a.fullSectionsTitre}); };
  $("#etat").textContent = "Chargement des articles du Code civil…";
  const premier = await page(0);
  const total = premier.num_rows_total || premier.rows.length;
  TOTAL_REFERENCES = total;
  ajouter(premier); ARTS = all.slice();
  $("#etat").textContent = `Chargement des articles : ${Math.min(100,total)} / ${total}`;
  for (let debut=100; debut<total; debut+=300) {
    const offsets=[debut,debut+100,debut+200].filter(o=>o<total);
    const pages=await Promise.all(offsets.map(page));
    pages.forEach(ajouter); ARTS=all.slice();
    $("#etat").textContent = `Chargement des articles : ${Math.min(debut+300,total)} / ${total}`;
  }
  await cache.put("articles.json",new Response(JSON.stringify(all)));
  articlesCharges = true;
  return all;
}
function afficher(list) {
  $("#res").innerHTML = list.map(a => `<article><h2>Article ${esc(a.num)}</h2>
  <div class="ou">${esc(texteBrut(a.ou))}</div><blockquote>${esc(a.texte)}</blockquote>
  <a href="https://www.legifrance.gouv.fr/codes/article_lc/${esc(a.id)}" target="_blank" rel="noopener">Vérifier sur Légifrance</a>
  <p><button data-exp="${esc(a.id)}">Expliquer simplement</button></p></article>`).join("") || "<p>Aucun article trouvé. Essaie d’autres mots.</p>";
}
async function ia(mode, question, article, messages, audio, profileContext = "") {
  if (!PROXY) throw new Error("IA non configurée.");
  const controle = new AbortController();
  const delai = setTimeout(() => controle.abort(), mode === "discuter" ? 35000 : 45000);
  try {
    const r = await fetch(PROXY, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": SUPABASE_PUBLIC_KEY },
      body: JSON.stringify({ mode, question, article, messages, audio, firstName: typeof prenomUtilisateur !== "undefined" ? prenomUtilisateur : "", profileContext }),
      signal: controle.signal
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || "IA indisponible (" + r.status + ")");
    if (typeof data.reponse !== "string" || !data.reponse.trim()) throw new Error("Réponse IA vide.");
    return data.reponse;
  } catch (e) {
    if (e.name === "AbortError" || controle.signal.aborted) throw new Error("Le service IA n'a pas répondu après 35 secondes. Le souci vient du serveur IA ou de son fournisseur, pas de ton message.");
    if (e instanceof TypeError) throw new Error("Connexion au service IA impossible. Vérifie ta connexion puis réessaie.");
    throw e;
  } finally { clearTimeout(delai); }
}
const parNum = n => ARTS.find(a => a.num === n);
async function chercher(q) {
  // Syntaxe explicite : « article 215 alinéa 3 ». Un numéro avec tiret
  // (ex. 215-3) reste toujours un numéro d'article distinct.
  const saisie = q.trim();
  const demandeAlinea = saisie.match(/^(?:art(?:icle)?\\.?\\s*)?(\\d+)\\s+alinéa\\s+(\\d+)$/i)
    || saisie.match(/^(?:art(?:icle)?\\.?\\s*)?(\\d+)\\s+alinea\\s+(\\d+)$/i);
  if (demandeAlinea) {
    const article = parNum(demandeAlinea[1]);
    return article ? [{ ...article, alineaDemande: Number(demandeAlinea[2]) }] : [];
  }
  const numeroArticle = saisie.match(/^(?:art(?:icle)?\\.?\\s*)?(\\d+(?:-\\d+)*)$/i);
  if (numeroArticle) {
    const exact = parNum(numeroArticle[1]);
    return exact ? [exact] : [];
  }
  const mots = norm(q).split(/\\W+/).filter(m => m.length > 3 && !["quels","quelles","parlent","parler","article","articles","dans","pour"].includes(m));
  if (!mots.length) return [];
  const titres = ARTS.filter(a => mots.some(m => norm(a.ou || "").includes(m)));
  if (titres.length) return titres.slice(0, 10);
  const candidats = ARTS.map(a => {
    const titre = norm(a.ou || ""), texte = norm(a.texte || "");
    const score = mots.filter(m => titre.includes(m)).length * 5 + mots.filter(m => texte.includes(m)).length;
    return { a, score };
  }).filter(x => x.score > 0).sort((x,y) => y.score-x.score);
  return candidats.slice(0,10).map(x=>x.a);
}
function afficher(list) {
  $("#res").innerHTML = list.map(a => {
    const paragraphes = String(a.texte || "").split(/\n\s*\n/).filter(x => x.trim());
    const texte = a.alineaDemande ? paragraphes.map((p,i) => '<p class="'+(i+1===a.alineaDemande?'alinea-cible':'')+'">'+esc(p)+'</p>').join('') : esc(a.texte);
    const indication = a.alineaDemande ? '<p class="alinea-indication">Recherche : alinéa '+a.alineaDemande+' de l’article '+esc(a.num)+'. L’article complet est affiché ci-dessous.</p>' : '';
    return '<article><h2>Article '+esc(a.num)+'</h2><div class="ou">'+esc(texteBrut(a.ou))+'</div>'+indication+'<blockquote>'+texte+'</blockquote><a href="https://www.legifrance.gouv.fr/codes/article_lc/'+esc(a.id)+'" target="_blank" rel="noopener">Vérifier sur Légifrance</a><p><button data-exp="'+esc(a.id)+'">Expliquer simplement</button></p></article>';
  }).join("") || "<p>Aucun article trouvé. Essaie d’autres mots.</p>";
}
$("#f").onsubmit = async e => { e.preventDefault(); if (chargementArticles && !articlesCharges) { $("#etat").textContent = "Chargement des articles, patiente un instant…"; try { await chargementArticles; } catch (err) { $("#etat").textContent = "Erreur : " + err.message; return; } } if (!ARTS.length) return; $("#etat").textContent = ""; afficher(await chercher($("#q").value)); };
function afficherBibliotheque() {
  $("#biblio").innerHTML = `
    <div class="biblio-entete">
      <span class="biblio-surtitre">BIBLIOTHÈQUE JURIDIQUE</span>
      <h2>Choisis ton métier</h2>
      <p>Retrouve les grands thèmes du Code civil utiles à ton activité.</p>
    </div>
    <div class="metiers-grille">${Object.entries(METIERS).map(([nom,m]) => `
      <button class="metier-carte" data-metier="${esc(nom)}">
        <span class="metier-icone">${m.icone}</span>
        <span class="metier-nom">${esc(nom)}</span>
        <span class="metier-desc">${esc(m.desc)}</span>
        <span class="metier-bas">${m.cats.length} rubriques <b>→</b></span>
      </button>`).join("")}</div>`;
}
function ouvrirMetier(nom) {
  const m = METIERS[nom];
  if (!m) return;
  $("#biblio").innerHTML = `
    <button class="retour-biblio" data-retour>← Tous les métiers</button>
    <div class="biblio-entete metier-detail-entete">
      <span class="metier-icone grand">${m.icone}</span>
      <span class="biblio-surtitre">BIBLIOTHÈQUE PAR MÉTIER</span>
      <h2>${esc(nom)}</h2><p>${esc(m.desc)}</p>
    </div>
    <div class="rubriques-grille">${m.cats.map((c,i)=>`
      <button class="rubrique-carte" data-cat="${i}" data-metier-actif="${esc(nom)}">
        <span class="rubrique-num">0${i+1}</span>
        <strong>${esc(c[0])}</strong>
        <span>${esc(c[3])}</span>
        <small>Articles ${c[1]} à ${c[2]}</small>
        <b>Consulter les articles →</b>
      </button>`).join("")}</div>`;
}
async function ouvrirRubrique(nom, index) {
  const c = METIERS[nom]?.cats[index];
  if (!articlesCharges && chargementArticles) {
    $("#biblio").innerHTML = '<div class="biblio-chargement" role="status">Chargement des articles de cette rubrique…</div>';
    try { await chargementArticles; }
    catch (e) { $("#biblio").innerHTML = '<p>Impossible de charger les articles : ' + esc(e.message) + '</p>'; return; }
  }
  if (!c) return;
  const list = ARTS.filter(a => { const n = parseInt(a.num,10); return n >= c[1] && n <= c[2]; });
  $("#biblio").innerHTML = `
    <button class="retour-biblio" data-metier-retour="${esc(nom)}">← Retour à ${esc(nom)}</button>
    <div class="biblio-entete">
      <span class="biblio-surtitre">${esc(nom.toUpperCase())}</span>
      <h2>${esc(c[0])}</h2><p>${esc(c[3])}</p>
      <span class="compteur-articles">${list.length} articles disponibles dans cette rubrique</span>
    </div>
    <div class="biblio-articles">${list.map(a => `
      <article class="article-biblio"><h3>Article ${esc(a.num)}</h3>
      <div class="ou">${esc(texteBrut(a.ou))}</div><blockquote>${esc(a.texte)}</blockquote>
      <a href="https://www.legifrance.gouv.fr/codes/article_lc/${esc(a.id)}" target="_blank" rel="noopener">Vérifier sur Légifrance ↗</a>
      <p><button data-exp="${esc(a.id)}">Expliquer simplement</button></p></article>`).join("") || "<p>Aucun article disponible dans cette rubrique.</p>"}</div>`;
  $("#biblio").scrollIntoView({behavior:"smooth",block:"start"});
}
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.v) {
    for (const s of ["recherche", "biblio", "discussion", "parametres"]) $("#" + s).hidden = s !== d.v;
    if (d.v === "biblio") afficherBibliotheque();
    document.querySelectorAll("nav button").forEach(x => x.classList.toggle("on", x === b)); $("#res").innerHTML = ""; if (d.v === "parametres") $("#parametres").scrollIntoView({behavior:"smooth",block:"start"});
  }
  if (d.metier) { ouvrirMetier(d.metier); return; }
  if (d.cat !== undefined) { await ouvrirRubrique(b.dataset.metierActif, +d.cat); return; }
  if (b.hasAttribute("data-retour")) { afficherBibliotheque(); return; }
  if (d.metierRetour) { ouvrirMetier(d.metierRetour); return; }
  if (d.a) { afficher(ARTS.filter(x => { const n = parseInt(x.num); return n >= +d.a && n <= +d.b; })); $("#res").scrollIntoView(); }
  if (d.exp) {
    const a = ARTS.find(x => x.id === d.exp), p = b.parentElement;
    let panneau = p.querySelector(".explication-ia");
    if (panneau) { panneau.hidden = !panneau.hidden; b.setAttribute("aria-expanded", String(!panneau.hidden)); b.querySelector(".fleche-explication").textContent = panneau.hidden ? "⌄" : "⌃"; return; }
    b.disabled = true; b.textContent = "Génération…";
    panneau = document.createElement("div"); panneau.className = "explication-ia"; panneau.innerHTML = '<div class="explication-titre">Explication générée par IA, à vérifier</div><div class="explication-corps">Rédaction en cours…</div>';
    p.append(panneau);
    try { panneau.querySelector(".explication-corps").innerHTML = markdownHTML(await ia("expliquer", "", `Article ${a.num} : ${a.texte}`)); }
    catch (err) { panneau.querySelector(".explication-corps").textContent = err.message; }
    b.disabled = false; b.innerHTML = 'Masquer l’explication <span class="fleche-explication">⌃</span>'; b.setAttribute("aria-expanded","true");
  }
});
$("#accueil-logo").addEventListener("click",()=>{$("[data-v=\"recherche\"]").click();window.scrollTo({top:0,behavior:"smooth"});});
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;b.classList.remove("clic-animation");requestAnimationFrame(()=>b.classList.add("clic-animation"));});
$("nav button").classList.add("on");
chargementArticles = charger();
chargementArticles.then(l => { ARTS = l; $("#etat").textContent = `${l.length} articles en vigueur disponibles (${TOTAL_REFERENCES} références recensées dans la base).`; }).catch(e => $("#etat").textContent = "Erreur : " + e.message);
// Écran d’accueil animé réservé à l’application installée (PWA)
(() => {
  const intro = $("#pwa-intro");
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (!intro || !standalone) return;
  intro.hidden = false;
  intro.setAttribute("aria-hidden", "false");
  document.documentElement.classList.add("pwa-intro-visible");
  const duree = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 350 : 1750;
  setTimeout(() => {
    intro.classList.add("pwa-intro-sortie");
    document.documentElement.classList.remove("pwa-intro-visible");
    setTimeout(() => { intro.hidden = true; intro.setAttribute("aria-hidden", "true"); }, 450);
  }, duree);
})();

// Les nouvelles versions restent en attente jusqu'au choix explicite de l'utilisateur.
if ("serviceWorker" in navigator) {
  let rechargementSW = false;
  let registrationSW = null;
  let inviteVisible = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (rechargementSW) return;
    rechargementSW = true;
    location.reload();
  });
  function proposerMiseAJour(reg) {
    if (!reg?.waiting || !navigator.serviceWorker.controller || inviteVisible) return;
    inviteVisible = true;
    let n = $("#maj");
    if (!n) {
      n = document.createElement("div");
      n.id = "maj";
      n.setAttribute("role", "status");
      n.setAttribute("aria-live", "polite");
      n.innerHTML = '<p><strong>Une nouvelle version est disponible</strong><br>Tes discussions sont conservées. Tu peux continuer à utiliser l’application et choisir quand l’actualiser.</p><button type="button" class="maj-appliquer">Mettre à jour</button><button type="button" class="tard">Plus tard</button>';
      document.body.append(n);
    }
    n.querySelector(".maj-appliquer").onclick = () => {
      const waiting = reg.waiting;
      if (waiting) {
        n.querySelector(".maj-appliquer").disabled = true;
        n.querySelector(".maj-appliquer").textContent = "Mise à jour…";
        waiting.postMessage({ type: "SKIP_WAITING" });
      } else {
        reg.update();
      }
    };
    n.querySelector(".tard").onclick = () => {
      n.remove();
      inviteVisible = false;
    };
  }
  function surveillerInstallation(reg) {
    if (reg.waiting) proposerMiseAJour(reg);
    reg.addEventListener("updatefound", () => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener("statechange", () => {
        if (installing.state === "installed" && navigator.serviceWorker.controller) proposerMiseAJour(reg);
      });
    });
  }
  async function verifierMiseAJour(reg) {
    if (!reg) return;
    try {
      await reg.update();
      // Une mise à jour peut être déjà installée et attendre derrière l'application active.
      if (reg.waiting) proposerMiseAJour(reg);
    } catch (_) {}
  }
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(reg => {
    registrationSW = reg;
    surveillerInstallation(reg);
    verifierMiseAJour(reg);
    // Vérification régulière même lorsque l'utilisateur reste dans l'application.
    setInterval(() => {
      if (!document.hidden) verifierMiseAJour(reg);
    }, 30000);
    window.addEventListener("focus", () => verifierMiseAJour(reg));
    window.addEventListener("online", () => verifierMiseAJour(reg));
  }).catch(() => {});
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && registrationSW) verifierMiseAJour(registrationSW);
  });
}
