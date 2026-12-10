/* Trame « Modèle d'application » — squelette standard des applications web du projet.
   Conventions : APPV et le cache du service worker avancent ensemble (format X.Y.Z),
   chaque version porte un commentaire ci-dessous et une NOTES dans sw.js. */
/* v1.0.1 : menus et visuel normalisés sur les trois applications : en-tête
   standard avec pastille engrenage, bandeau aligné, export et import en
   liste de réglages, section GitHub placée après l'export. */
/* v1.0.2 : alignement sur le standard publié de la famille : thème sombre
   par défaut, fenêtre de confirmation interne à la place des boîtes natives
   (confirmerInterne renvoie une promesse), cascade Échap confirmation puis
   réglages, import par bouton avec champ de fichier masqué. */

const APP = "Application modèle";
const APPV = "1.0.2";
const DATA_KEY = "modele-appli-v1";
const THEME_KEY = "modele-appli-theme";
const GH_KEY = "modele-appli-gh";

/* ---------- État ---------- */

let state = { items: [] };

function chargerDonnees() {
  try {
    const v = JSON.parse(localStorage.getItem(DATA_KEY));
    if (v && typeof v === "object" && Array.isArray(v.items)) state = v;
  } catch (e) { /* stockage illisible : repli silencieux sur l'état vide */ }
}
function sauvegarder() { localStorage.setItem(DATA_KEY, JSON.stringify(state)); }

/* ---------- Thème ---------- */

let themeMode = localStorage.getItem(THEME_KEY) || "dark";

function appliquerTheme() {
  const clair = themeMode === "light" || (themeMode === "system" && window.matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.setAttribute("data-theme", clair ? "light" : "dark");
  const mt = document.querySelector('meta[name="theme-color"]');
  if (mt) mt.setAttribute("content", clair ? "#f2f3f8" : "#0b0d14");
  for (const b of document.querySelectorAll("#choix-theme button")) b.classList.toggle("act", b.dataset.themePref === themeMode);
}

/* ---------- Toast ---------- */

function toast(msg) {
  const t = document.getElementById("toast");
  t.innerHTML = "";
  t.textContent = msg;
  t.classList.add("open");
  clearTimeout(toast._h);
  toast._h = setTimeout(() => t.classList.remove("open"), 2600);
}

/* ---------- Fenêtre de confirmation interne (standard commun) ----------
   Remplace les boîtes natives, muettes dans une application installée
   sur certains appareils (iOS). Retourne une promesse : true (Confirmer),
   false (Annuler, Échap ou clic sur le voile). */
var confirmResolue = null;

function confirmerInterne(titre, texte) {
  return new Promise((res) => {
    confirmResolue = res;
    document.getElementById("confirm-titre").textContent = titre;
    document.getElementById("confirm-texte").textContent = texte;
    document.getElementById("modal-confirm").classList.add("open");
  });
}

function fermerConfirm(valeur) {
  const m = document.getElementById("modal-confirm");
  if (!m.classList.contains("open")) return;
  m.classList.remove("open");
  if (confirmResolue) { confirmResolue(valeur); confirmResolue = null; }
}

/* ---------- Synchronisation GitHub (standard commun) ----------
   Envoi et récupération manuels, récupération à l'ouverture (option),
   sauvegarde automatique toutes les 5 minutes si les données ont changé
   (anti-doublon de commits), silencieuse sans configuration. */

const GH_DEFAUT = { owner: "", repo: "", file: "donnees.json", token: "", pullOpen: false, saveAuto: true, lastSha: null, lastContent: null, lastSend: 0 };

function ghConfig() {
  try { return Object.assign({}, GH_DEFAUT, JSON.parse(localStorage.getItem(GH_KEY)) || {}); }
  catch (e) { return Object.assign({}, GH_DEFAUT); }
}
function ghSave(c) { localStorage.setItem(GH_KEY, JSON.stringify(c)); }

function b64e(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function b64d(b64) {
  const bin = atob(String(b64).replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function ghStatut(msg) {
  const el = document.getElementById("gh-statut");
  el.textContent = msg;
  el.classList.remove("cachee");
}
function lireChampsGh() {
  const c = ghConfig();
  c.owner = document.getElementById("gh-proprio").value.trim();
  c.repo = document.getElementById("gh-depot").value.trim();
  c.file = document.getElementById("gh-fichier").value.trim() || "donnees.json";
  c.token = document.getElementById("gh-jeton").value.trim();
  c.pullOpen = document.getElementById("gh-auto").checked;
  c.saveAuto = document.getElementById("gh-sauvegarde-auto").checked;
  ghSave(c);
}
function remplirChampsGh() {
  const c = ghConfig();
  document.getElementById("gh-proprio").value = c.owner;
  document.getElementById("gh-depot").value = c.repo;
  document.getElementById("gh-fichier").value = c.file;
  document.getElementById("gh-jeton").value = c.token;
  document.getElementById("gh-auto").checked = !!c.pullOpen;
  document.getElementById("gh-sauvegarde-auto").checked = c.saveAuto !== false;
}

function contenuSauvegarde() { return b64e(JSON.stringify({ app: APP, version: APPV, date: new Date().toISOString(), donnees: state }, null, 2)); }

async function ghEnvoyer(auto) {
  const c = ghConfig();
  if (!auto) lireChampsGh();
  if (auto && c.saveAuto === false) return;
  if (!c.token || !c.owner || !c.repo) { if (!auto) toast("Renseignez propriétaire, dépôt et jeton."); return; }
  const contenu = contenuSauvegarde();
  if (auto && c.lastContent === contenu) return;
  const url = "https://api.github.com/repos/" + c.owner + "/" + c.repo + "/contents/" + encodeURIComponent(c.file);
  const entetes = { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" };
  try {
    let sha = null;
    const r = await fetch(url, { headers: entetes });
    if (r.ok) { const j = await r.json(); sha = j.sha; }
    else if (r.status !== 404) { const msg = "Échec de la lecture distante (statut " + r.status + ")"; if (auto) { console.warn("Sync GitHub : " + msg); return; } ghStatut(msg); return; }
    const res = await fetch(url, { method: "PUT", headers: entetes, body: JSON.stringify({ message: APP + " " + APPV + (auto ? " (sauvegarde auto)" : " (envoi manuel)"), content: contenu, sha: sha || undefined }) });
    if (res.ok) {
      c.lastContent = contenu;
      c.lastSend = Date.now();
      ghSave(c);
      if (!auto) { ghStatut("Sauvegarde envoyée sur GitHub."); toast("Sauvegarde envoyée."); }
    } else {
      const msg = "Échec de l'envoi (statut " + res.status + ")";
      if (auto) console.warn("Sync GitHub : " + msg); else { ghStatut(msg); toast("Échec de l'envoi GitHub."); }
    }
  } catch (e) {
    const msg = "Connexion à GitHub impossible";
    if (auto) console.warn("Sync GitHub : " + msg); else { ghStatut(msg); toast("Connexion à GitHub impossible."); }
  }
}

async function ghRecuperer(auto) {
  const c = ghConfig();
  if (!c.token || !c.owner || !c.repo) return;
  const url = "https://api.github.com/repos/" + c.owner + "/" + c.repo + "/contents/" + encodeURIComponent(c.file);
  try {
    const r = await fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } });
    if (!r.ok) { if (!auto) { ghStatut("Fichier distant introuvable (statut " + r.status + ")."); } return; }
    const j = await r.json();
    if (j.sha === c.lastSha) return;
    const data = JSON.parse(b64d(j.content));
    const donnees = data && data.donnees !== undefined ? data.donnees : data;
    if (!donnees || typeof donnees !== "object") return;
    state = { items: Array.isArray(donnees.items) ? donnees.items : [] };
    sauvegarder();
    const nc = ghConfig();
    nc.lastSha = j.sha;
    nc.lastContent = contenuSauvegarde();
    ghSave(nc);
    if (!auto) { ghStatut("Données récupérées depuis GitHub."); toast("Données récupérées."); }
  } catch (e) {
    const msg = "Connexion à GitHub impossible";
    if (auto) console.warn("Sync GitHub : " + msg); else { ghStatut(msg); toast("Connexion à GitHub impossible."); }
  }
}

setInterval(() => ghEnvoyer(true), 300000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) ghEnvoyer(true); });

/* ---------- Export et import ---------- */

function exporterSauvegarde() {
  const enveloppe = { app: APP, version: APPV, date: new Date().toISOString(), donnees: state };
  const blob = new Blob([JSON.stringify(enveloppe, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "sauvegarde-modele-appli.json";
  a.click();
  URL.revokeObjectURL(a.href);
}

function importerSauvegarde(texte) {
  const data = JSON.parse(texte);
  const donnees = data && data.donnees !== undefined ? data.donnees : data;
  if (!donnees || typeof donnees !== "object") { toast("Fichier illisible."); return; }
  const nb = Array.isArray(donnees.items) ? donnees.items.length : 0;
  confirmerInterne("Importer la sauvegarde", "L'import remplace les données actuelles de cet appareil par les " + nb + " éléments du fichier. Continuer ?").then((ok) => {
    if (!ok) return;
    state = { items: Array.isArray(donnees.items) ? donnees.items : [] };
    sauvegarder();
    toast("Sauvegarde importée.");
  });
}

/* ---------- Indicateur hors ligne ---------- */

function majEtatConnexion() {
  const el = document.getElementById("pied-connexion");
  if (el) el.style.display = navigator.onLine ? "none" : "inline";
}

/* ---------- Carte « Mise à jour effectuée » ---------- */

async function majCarte() {
  let cible = "nouvelle version";
  let notes = "Rechargez l'application pour appliquer la mise à jour.";
  try {
    const r = await fetch("sw.js?v=" + Date.now());
    const t = await r.text();
    const cache = /CACHE\s*=\s*"([^"]+)"/.exec(t);
    if (cache) { const v = /([0-9]+\.[0-9]+\.[0-9]+)/.exec(cache[1]); if (v) cible = v[1]; }
    const nt = /NOTES\s*=\s*"([^"]*)"/.exec(t);
    if (nt) notes = nt[1];
  } catch (e) { /* hors ligne : texte de repli */ }
  document.getElementById("upFrom").textContent = APPV;
  document.getElementById("upTo").textContent = cible;
  document.getElementById("upNotes").textContent = notes;
  document.getElementById("upCard").style.display = "flex";
}

/* ---------- Fenêtre Réglages ---------- */

function ouvrirReglages() {
  remplirChampsGh();
  document.getElementById("apropos").textContent = APP + " · version " + APPV + " · application web progressive.";
  document.getElementById("modal-reglages").classList.add("open");
}
function fermerReglages() {
  lireChampsGh();
  document.getElementById("modal-reglages").classList.remove("open");
}

/* ---------- Branchement des événements ---------- */

function brancherEvenements() {
  document.getElementById("btn-reglages").onclick = ouvrirReglages;
  document.getElementById("btn-fermer-reglages").onclick = fermerReglages;
  document.getElementById("modal-reglages").addEventListener("click", (e) => { if (e.target.id === "modal-reglages") fermerReglages(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (document.getElementById("modal-confirm").classList.contains("open")) fermerConfirm(false);
    else fermerReglages();
  });

  document.getElementById("confirm-ok").onclick = () => fermerConfirm(true);
  document.getElementById("confirm-annuler").onclick = () => fermerConfirm(false);
  document.getElementById("modal-confirm").addEventListener("click", (e) => { if (e.target.id === "modal-confirm") fermerConfirm(false); });

  for (const b of document.querySelectorAll("#choix-theme button")) {
    b.onclick = () => { themeMode = b.dataset.themePref; localStorage.setItem(THEME_KEY, themeMode); appliquerTheme(); };
  }

  document.getElementById("btn-gh-envoyer").onclick = () => ghEnvoyer(false);
  document.getElementById("btn-gh-recuperer").onclick = () => ghRecuperer(false);
  for (const id of ["gh-proprio", "gh-depot", "gh-fichier", "gh-jeton"]) {
    document.getElementById(id).addEventListener("change", lireChampsGh);
  }
  document.getElementById("gh-auto").addEventListener("change", lireChampsGh);
  document.getElementById("gh-sauvegarde-auto").addEventListener("change", lireChampsGh);

  document.getElementById("btn-export").onclick = exporterSauvegarde;
  document.getElementById("btn-import-btn").onclick = () => document.getElementById("btn-import").click();
  document.getElementById("btn-import").addEventListener("change", (ev) => {
    const f = ev.target && ev.target.files && ev.target.files[0];
    if (!f) return;
    ev.target.value = ""; /* réarmé d'emblée : une seconde sélection du même fichier redéclenche l'import */
    const rd = new FileReader();
    rd.onload = () => { try { importerSauvegarde(String(rd.result)); } catch (e) { toast("Lecture du fichier impossible."); } };
    rd.readAsText(f);
  });

  document.getElementById("btn-raz").onclick = () => {
    confirmerInterne("Effacer toutes les données", "Toutes les données et réglages de cet appareil seront définitivement effacés. Continuer ?").then((ok) => {
      if (!ok) return;
      localStorage.removeItem(DATA_KEY);
      localStorage.removeItem(GH_KEY);
      state = { items: [] };
      sauvegarder();
      toast("Données effacées.");
    });
  };

  document.getElementById("upLater").onclick = () => { document.getElementById("upCard").style.display = "none"; };
  document.getElementById("upBtn").onclick = () => location.reload();

  window.addEventListener("online", () => { majEtatConnexion(); toast("Connexion rétablie."); });
  window.addEventListener("offline", () => { majEtatConnexion(); toast("Connexion perdue. Les saisies restent enregistrées sur cet appareil."); });
}

/* ---------- Amorçage ---------- */

chargerDonnees();
appliquerTheme();
brancherEvenements();
majEtatConnexion();
document.getElementById("pied").innerHTML = APP + " · version " + APPV + '<span id="pied-connexion" style="display:' + (navigator.onLine ? "none" : "inline") + '"> · hors ligne</span>';

/* Récupération automatique à l'ouverture si l'option est cochée. */
(async () => {
  try {
    const c = ghConfig();
    if (c.pullOpen && c.token) await ghRecuperer(true);
  } catch (e) { /* silencieux */ }
})();

/* Service worker et carte de mise à jour. */
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js?v=" + APPV).then((reg) => {
    reg.addEventListener("updatefound", () => {
      const n = reg.installing;
      if (!n) return;
      n.addEventListener("statechange", () => {
        if (n.state === "installed" && navigator.serviceWorker.controller) majCarte();
      });
    });
  }).catch(() => {});
}
