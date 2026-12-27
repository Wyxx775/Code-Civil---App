const PROXY = "https://kusvezfhaioqvnevjfrw.supabase.co/functions/v1/ia";
const SUPABASE_PUBLIC_KEY = "sb_publishable_9OTvDrvO5bmEPT-sl3AjaA_5NEV4-uG";
const SRC = "https://datasets-server.huggingface.co/rows?dataset=louisbrulenaudet/code-civil&config=default&split=train&length=100&offset=";
const METIERS = {
 "Notaire":[["Successions",720,892],["Donations et testaments",893,1099],["Régimes matrimoniaux",1387,1581],["Vente",1582,1701]],
 "Avocat":[["Divorce",229,309],["Contrats",1101,1231],["Responsabilité",1240,1253],["Prescription",2219,2279]],
 "Agent immobilier":[["Propriété",544,577],["Servitudes",637,710],["Vente",1582,1701],["Location",1708,1762]],
 "Travail social":[["Autorité parentale",371,387],["Protection des majeurs",414,495]],
 "Entrepreneur":[["Contrats",1101,1231],["Société",1832,1873],["Mandat",1984,2010]],
 "Banque":[["Prêt",1874,1914],["Cautionnement",2288,2320]]
};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
let ARTS = [];

async function page(o) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(SRC + o);
    if (r.ok) return r.json();
    await new Promise(ok => setTimeout(ok, 3000 * (i + 1)));
  }
  throw new Error("téléchargement impossible, réessaie plus tard");
}
async function charger() {
  const cache = await caches.open("code-civil-data");
  const hit = await cache.match("articles.json");
  if (hit) return hit.json();
  const all = []; let total = 1;
  for (let o = 0; o < total; o += 100) {
    const d = await page(o); total = d.num_rows_total;
    for (const { row: a } of d.rows)
      if (a.etat === "VIGUEUR") all.push({ num: a.num, texte: a.texte, id: a.id, ou: a.fullSectionsTitre });
    $("#etat").textContent = `Premier chargement du Code : ${Math.min(o + 100, total)} / ${total}`;
  }
  await cache.put("articles.json", new Response(JSON.stringify(all)));
  return all;
}
function afficher(list) {
  $("#res").innerHTML = list.map(a => `<article><h2>Article ${esc(a.num)}</h2>
  <div class="ou">${esc(a.ou)}</div><blockquote>${esc(a.texte)}</blockquote>
  <a href="https://www.legifrance.gouv.fr/codes/article_lc/${esc(a.id)}" target="_blank" rel="noopener">Vérifier sur Légifrance</a>
  <p><button data-exp="${esc(a.id)}">Expliquer simplement</button></p></article>`).join("") || "<p>Aucun article trouvé. Essaie d’autres mots.</p>";
}
async function ia(mode, question, article, messages) {
  if (!PROXY) throw new Error("IA non configurée.");
  const r = await fetch(PROXY, {
    method: "POST",
    headers: { "Content-Type": "application/json", "apikey": SUPABASE_PUBLIC_KEY },
    body: JSON.stringify({ mode, question, article, messages })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "IA indisponible (" + r.status + ")");
  if (typeof data.reponse !== "string" || !data.reponse.trim()) throw new Error("Réponse IA vide.");
  return data.reponse;
}
const parNum = n => ARTS.find(a => a.num === n);
async function chercher(q) {
  const n = q.trim().match(/^(?:art(?:icle)?\.?\s*)?(\d+(?:-\d+)*)$/i);
  if (n) return [parNum(n[1])].filter(Boolean);

  // La recherche locale identifie d'abord les articles candidats.
  // On transmet ensuite leurs références ET leur texte à l'IA : elle ne doit pas inventer les numéros.
  const mots = norm(q).split(/\W+/).filter(m => m.length > 3 && !["quels", "quelles", "parlent", "parler", "article", "articles"].includes(m));
  const candidats = ARTS.map(a => {
    const titre = norm(a.ou || "");
    const texte = norm(a.texte || "");
    const scoreTitre = mots.filter(m => titre.includes(m)).length * 5;
    const scoreTexte = mots.filter(m => texte.includes(m)).length;
    return { a, score: scoreTitre + scoreTexte };
  }).filter(x => x.score > 0).sort((x, y) => y.score - x.score).slice(0, 30).map(x => x.a);

  if (PROXY && candidats.length) try {
    const contexte = candidats.map(a =>
      `Article ${a.num} — ${a.ou || ""}\n${String(a.texte || "").slice(0, 900)}`
    ).join("\n\n");
    const nums = (await ia("trouver", q + "\n\nArticles candidats issus du Code civil :\n" + contexte))
      .match(/\d+(?:-\d+)*/g) || [];
    const l = [...new Set(nums)].map(parNum).filter(Boolean);
    if (l.length) return l.slice(0, 6);
  } catch (e) { $("#etat").textContent = "Recherche IA indisponible : " + e.message; }

  // Repli local si le service IA est indisponible.
  return candidats.slice(0, 10);
}
$("#f").onsubmit = async e => { e.preventDefault(); if (!ARTS.length) return; $("#etat").textContent = ""; afficher(await chercher($("#q").value)); };
$("#biblio").innerHTML = Object.entries(METIERS).map(([m, l]) => `<h3>${m}</h3>` + l.map(([t, a, b]) => `<button data-a="${a}" data-b="${b}">${t}</button>`).join("")).join("");
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.v) {
    for (const s of ["recherche", "biblio", "discussion"]) $("#" + s).hidden = s !== d.v;
    document.querySelectorAll("nav button").forEach(x => x.classList.toggle("on", x === b)); $("#res").innerHTML = "";
  }
  if (d.a) { afficher(ARTS.filter(x => { const n = parseInt(x.num); return n >= +d.a && n <= +d.b; })); $("#res").scrollIntoView(); }
  if (d.exp) {
    const a = ARTS.find(x => x.id === d.exp), p = b.parentElement; p.className = "ia"; p.textContent = "Rédaction en cours…";
    try { p.textContent = "Explication générée par IA, à vérifier :\n" + await ia("expliquer", "", `Article ${a.num} : ${a.texte}`); }
    catch (err) { p.textContent = err.message; }
  }
});
$("nav button").classList.add("on");
charger().then(l => { ARTS = l; $("#etat").textContent = `${l.length} articles disponibles.`; }).catch(e => $("#etat").textContent = "Erreur : " + e.message);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

const FICHIERS = ["./", "index.html", "style.css", "app.js", "chat.js", "manifest.json", "icon-192.png", "icon-512.png"];
async function verifierMaj() {
  try {
    const c = await caches.open("app-v1"), neufs = []; let change = false;
    for (const u of FICHIERS) {
      const r = await fetch(u, { cache: "no-store" }), vieux = await c.match(u);
      if (!r.ok) return;
      if (vieux && await vieux.text() !== await r.clone().text()) change = true;
      neufs.push([u, r]);
    }
    if (!change || $("#maj")) return;
    const n = document.createElement("div");
    n.id = "maj"; n.setAttribute("role", "status");
    n.innerHTML = '<p><strong>Nouvelle version disponible</strong><br>Tes discussions sont conservées.</p><button>Mettre à jour</button><button class="tard">Plus tard</button>';
    n.firstChild.nextSibling.onclick = async () => { for (const [u, r] of neufs) await c.put(u, r.clone()); location.reload(); };
    n.lastChild.onclick = () => n.remove();
    document.body.append(n);
  } catch { }
}
verifierMaj();
document.addEventListener("visibilitychange", () => { if (!document.hidden) verifierMaj(); });