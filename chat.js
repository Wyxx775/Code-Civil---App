// Discussions enregistrées localement dans IndexedDB
const db = new Promise((ok, ko) => {
  const r = indexedDB.open("discussions", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("c", { keyPath: "id" });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error);
});
const base = async (mode, f) => {
  const d = await db;
  return new Promise((ok, ko) => {
    const r = f(d.transaction("c", mode).objectStore("c"));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
};
const sauver = c => base("readwrite", s => s.put(c));
let convs = [], conv, photo = "", audio = null, rec, reco, entendu = "", occupe = false;
const neuve = () => ({ id: Date.now(), titre: "Nouvelle discussion", msgs: [] });

function rendreTexte(source) {
  const lignes = String(source ?? "").split(/\\r?\\n/);
  let html = "", liste = [];
  const inline = s => esc(s)
    .replace(/\\*\\*(.+?)\\*\\*/g, "<strong>$1</strong>")
    .replace(/\\*(.+?)\\*/g, "<em>$1</em>");
  const fermer = () => { if (liste.length) { html += "<ul>" + liste.map(x => "<li>" + inline(x) + "</li>").join("") + "</ul>"; liste = []; } };
  for (const ligne of lignes) {
    const puce = ligne.match(/^\\s*[-*]\\s+(.+)/);
    if (puce) { liste.push(puce[1]); continue; }
    fermer();
    if (!ligne.trim()) { html += '<div class="message-espace"></div>'; continue; }
    const titre = ligne.match(/^\\s*#{1,3}\\s+(.+)/);
    html += titre ? "<h4>" + inline(titre[1]) + "</h4>" : "<p>" + inline(ligne) + "</p>";
  }
  fermer();
  return html;
}

function dessiner() {
  $("#liste").innerHTML = convs.map(c => `
    <div class="conversation-ligne ${c === conv ? "selectionnee" : ""}">
      <button class="conversation-ouvrir" data-c="${c.id}" title="${esc(c.titre)}">
        <span class="conversation-icone" aria-hidden="true">▤</span>
        <span class="conversation-titre">${esc(c.titre)}</span>
      </button>
      <button class="conversation-menu" data-menu="${c.id}" aria-label="Actions pour ${esc(c.titre)}" title="Renommer ou supprimer">⋯</button>
      <div class="conversation-actions" data-actions="${c.id}" hidden>
        <button data-rename="${c.id}">Renommer</button>
        <button data-delete="${c.id}" class="danger">Supprimer</button>
      </div>
    </div>`).join("") || '<p class="liste-vide">Tes discussions apparaîtront ici.</p>';

  $("#fil").innerHTML = conv.msgs.map(m => {
    const liens = m.role === "assistant"
      ? [...new Set([...m.texte.matchAll(/articles? (\d+(?:-\d+)*)/gi)].map(x => x[1]))]
          .filter(parNum).map(n => `<button data-n="${n}">Lire l’article ${n}</button>`).join("")
      : "";
    return `<div class="msg ${m.role}">${m.photo ? `<img src="${m.photo}" alt="Photo jointe">` : ""}${m.audio ? `<audio controls src="${URL.createObjectURL(m.audio)}"></audio>` : ""}<div class="message-texte">${rendreTexte(m.texte)}</div>${liens}</div>`;
  }).join("") + (occupe ? '<div class="points" aria-label="Réponse en cours"><i></i><i></i><i></i></div>' : "");
  $("#fil").scrollTop = 1e9;
}

async function envoyer() {
  const texte = $("#saisie").value.trim() || entendu;
  if (occupe || (!texte && !photo && !audio)) return;
  const c = conv, m = { role: "user", texte, photo, audio };
  if (!c.msgs.length && texte) c.titre = texte.slice(0, 38);
  c.msgs.push(m);
  $("#saisie").value = "";
  $("#apercu").textContent = "";
  photo = entendu = "";
  audio = null;
  occupe = true;
  dessiner();
  let reponse;
  try {
    if (!texte && !m.photo) {
      reponse = "Je n’ai pas pu transcrire ce message vocal. Utilise la dictée ou écris ta question.";
    } else {
      const messages = c.msgs.slice(-8).map(x => ({ role: x.role, texte: x.texte, photo: x.photo }));
      const cites = [...texte.matchAll(/(?:article|art\.?)\s*(\d+(?:-\d+)*)/gi)].map(x => parNum(x[1])).filter(Boolean);
      if (cites.length && messages.length) {
        messages.at(-1).texte += "\n\nTexte officiel :\n" + cites.map(a => a.num + " : " + a.texte).join("\n");
      }
      reponse = await ia("discuter", "", "", messages);
    }
  } catch (e) { reponse = e.message; }
  c.msgs.push({ role: "assistant", texte: reponse });
  occupe = false;
  await sauver(c);
  dessiner();
  dessinerListe();
}

function dessinerListe() {
  $("#liste").innerHTML = convs.map(c => `
    <div class="conversation-ligne ${c === conv ? "selectionnee" : ""}">
      <button class="conversation-ouvrir" data-c="${c.id}" title="${esc(c.titre)}">
        <span class="conversation-icone" aria-hidden="true">▤</span>
        <span class="conversation-titre">${esc(c.titre)}</span>
      </button>
      <button class="conversation-menu" data-menu="${c.id}" aria-label="Actions pour ${esc(c.titre)}" title="Renommer ou supprimer">⋯</button>
      <div class="conversation-actions" data-actions="${c.id}" hidden>
        <button data-rename="${c.id}">Renommer</button>
        <button data-delete="${c.id}" class="danger">Supprimer</button>
      </div>
    </div>`).join("") || '<p class="liste-vide">Tes discussions apparaîtront ici.</p>';
}

const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
function ecouter(surTexte, fin) {
  if (!Reco) return null;
  const r = new Reco();
  r.lang = "fr-FR";
  r.continuous = true;
  r.onresult = e => surTexte([...e.results].map(x => x[0].transcript).join(" "));
  r.onend = fin;
  r.start();
  return r;
}

$("#dicter").onclick = e => {
  if (reco) return reco.stop();
  const b = e.currentTarget, avant = $("#saisie").value;
  reco = ecouter(t => $("#saisie").value = (avant + " " + t).trim(), () => {
    reco = null;
    b.classList.remove("actif");
  });
  if (reco) b.classList.add("actif");
  else $("#apercu").textContent = "Dictée non disponible sur ce navigateur.";
};

$("#vocal").onclick = async e => {
  const b = e.currentTarget;
  if (rec) return rec.stop();
  try {
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true }), morceaux = [];
    rec = new MediaRecorder(flux);
    entendu = "";
    const tr = ecouter(t => entendu = t);
    rec.ondataavailable = x => morceaux.push(x.data);
    rec.onstop = () => {
      tr?.stop();
      flux.getTracks().forEach(t => t.stop());
      b.classList.remove("actif");
      audio = new Blob(morceaux, { type: rec.mimeType });
      rec = null;
      setTimeout(envoyer, 800);
    };
    rec.start();
    b.classList.add("actif");
  } catch { $("#apercu").textContent = "Micro refusé ou indisponible."; }
};

$("#photo").onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  const img = await createImageBitmap(f), cv = document.createElement("canvas");
  let taille = 1024;
  do {
    const k = Math.min(1, taille / Math.max(img.width, img.height));
    cv.width = img.width * k;
    cv.height = img.height * k;
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    photo = cv.toDataURL("image/jpeg", .7);
    taille *= .8;
  } while (photo.length >= 180000);
  $("#apercu").innerHTML = `<img src="${photo}" alt="Photo à envoyer"> <button type="button" id="oter">Retirer</button>`;
  e.target.value = "";
};

$("#envoi").onsubmit = e => { e.preventDefault(); envoyer(); };

document.addEventListener("click", e => {
  if (!e.target.closest(".conversation-ligne")) {
    document.querySelectorAll(".conversation-actions").forEach(x => x.hidden = true);
  }
});
$("#discussion").addEventListener("click", async e => {
  const b = e.target.closest("button");
  if (!b) return;

  if (b.dataset.menu) {
    const id = b.dataset.menu;
    const menu = $(`[data-actions="${id}"]`);
    document.querySelectorAll(".conversation-actions").forEach(x => { if (x !== menu) x.hidden = true; });
    menu.hidden = !menu.hidden;
    return;
  }
  if (b.dataset.c) {
    conv = convs.find(c => c.id === +b.dataset.c);
  } else if (b.id === "nouv") {
    conv = neuve();
    convs.unshift(conv);
    await sauver(conv);
  } else if (b.dataset.rename) {
    const c = convs.find(x => x.id === +b.dataset.rename);
    const t = prompt("Nouveau nom de la discussion", c?.titre ?? "");
    if (t?.trim()) { c.titre = t.trim().slice(0, 80); await sauver(c); }
  } else if (b.dataset.delete) {
    const c = convs.find(x => x.id === +b.dataset.delete);
    if (!c || !confirm(`Supprimer « ${c.titre} » définitivement ?`)) return;
    await base("readwrite", s => s.delete(c.id));
    convs = convs.filter(x => x !== c);
    if (!convs.length) convs = [neuve()];
    if (conv === c) conv = convs[0];
  } else if (b.id === "oter") {
    photo = "";
    $("#apercu").textContent = "";
  } else if (b.dataset.n) {
    $('[data-v="recherche"]').click();
    afficher([parNum(b.dataset.n)]);
    return;
  } else return;

  dessiner();
}

);
base("readonly", s => s.getAll()).then(l => {
  convs = l.reverse();
  if (!convs.length) convs = [neuve()];
  conv = convs[0];
  dessiner();
});
