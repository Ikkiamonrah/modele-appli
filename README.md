# Application modèle — trame de départ des applications web du projet

Trame standard servant de point de départ aux nouvelles applications web du projet
(Planning Famille, Gestion des tâches, Collection Vinyle, Suivi Alcool et Notion
partagent ce standard). Charte graphique commune, composants et modules prêts à
l'emploi, conventions de développement et de publication consolidées.

Accès : https://ikkiamonrah.github.io/modele-appli/

## Structure des fichiers (format de référence : Gestion des tâches)

| Fichier | Rôle |
|---|---|
| `index.html` | Page unique : en-tête, vue principale, bandeau de navigation, pied de version, fenêtre Réglages, carte de mise à jour, toast |
| `css/style.css` | Charte graphique standard : variables de thème, composants, thème sombre et clair |
| `js/app.js` | Logique : état et persistance, thème, synchronisation GitHub, export et import, indicateur hors ligne, carte de mise à jour |
| `sw.js` | Service worker unifié (code strictement identique dans toutes les applications du projet) |
| `manifest.webmanifest` | Manifeste PWA standard : 2 icônes PNG `any maskable`, raccourcis |
| `icon.svg` | Favicon vectoriel |
| `scripts/icones.js` et `.github/workflows/icones.yml` | Génération automatique des icônes PNG d'installation (`icon-192.png`, `icon-512.png`) par GitHub Actions, sans dépendance |

## Composants standard inclus

- **En-tête** : logo, titre, bouton Réglages (icône engrenage).
- **Bandeau de navigation inférieur** (latéral sur grand écran et en paysage étroit) + **pied de version** (`Application · version X.Y.Z`, indicateur « hors ligne » intégré).
- **Fenêtre Réglages** au contenu standard : Thème (Sombre / Clair / Système), Synchronisation GitHub, Export et import, Réinitialiser, À propos.
- **Fenêtre de confirmation interne** (`confirmerInterne(titre, texte)` dans `js/app.js`) : remplace les boîtes natives, retourne une promesse (`true` sur Confirmer, `false` sur Annuler, Échap ou clic sur le voile).
- **Carte « Mise à jour effectuée »** : saut de version, nouveautés lues dans `sw.js`, boutons Plus tard / Recharger.
- **Indicateur hors ligne** : affichage au boot et sur les transitions en ligne, toasts de transition.
- **Toast** unique pour tous les messages.

## Modules standard inclus

- **Synchronisation GitHub** (module commun) : champs Propriétaire, Dépôt des données, Fichier, Jeton d'accès ; options « Récupérer à l'ouverture » et « Sauvegarde auto (5 min) » ; boutons « 📤 Envoyer » et « ↓ Récupérer » en pleine largeur ; envoi uniquement si les données ont changé (anti-doublon de commits) ; silencieuse sans configuration ; API `api.github.com/repos/.../contents/...` (GET pour le SHA, PUT avec SHA). Le jeton fine-grained doit avoir l'accès `Contents : Read and write` sur le dépôt de données.
- **Service worker unifié** : navigation réseau d'abord avec repli hors ligne sur le cache, ressources cache d'abord, installation tolérante (`Promise.allSettled` + `cache: "reload"`), purge des anciens caches, liste CDN optionnelle (inerte si inutilisée).
- **Icônes PNG automatiques** : `scripts/icones.js` (Node pur, module `zlib`, sans dépendance) rastérise le dessin de `icon.svg` en `icon-192.png` et `icon-512.png` ; le workflow GitHub Actions « Icones PNG » les commite au push de `scripts/icones.js` ou du workflow, ou à la relance manuelle (onglet Actions → Run workflow). Le manifeste et `apple-touch-icon` les référencent : leur présence rend l'application installable depuis GitHub Pages.
- **Thème** : sombre par défaut, clair et système, mise à jour dynamique de la balise `meta theme-color` (`#f2f3f8` en clair, `#0b0d14` en sombre).

## Conventions de développement

1. **Versionnement** : format `X.Y.Z`. La constante `APPV` dans `js/app.js`, le pied de page et le cache du service worker (`<application>-<version>`) avancent ensemble. Chaque version porte un commentaire `/* vX.Y.Z : ... */` dans `js/app.js`.
2. **Notes de version** : la constante `NOTES` du `sw.js` décrit les changements de SA version, à mettre à jour à chaque publication. Elle alimente la carte « Mise à jour effectuée ».
3. **Messages de commit** : `Version X.Y.Z : description concise de la modification`.
4. **Export et import** : enveloppe JSON standard `{ "app": ..., "version": ..., "date": ..., "donnees": ... }`.
5. **Aucune boîte de dialogue native** : toasts et fenêtres internes pour tous les messages et toutes les confirmations (`confirmerInterne` retourne une promesse, cascade Échap : confirmation puis réglages).

## Démarrage d'une nouvelle application

1. Créer le dépôt depuis cette trame, puis renommer l'application dans : `index.html` (titre, en-tête, manifeste), `js/app.js` (`APP`, `APPV`, clés `localStorage`), `manifest.webmanifest`, `sw.js` (`CACHE`).
2. Développer la vue principale dans `<main>` et les vues supplémentaires dans le bandeau de navigation.
3. Remplacer `icon.svg` par le dessin de l'application et adapter la fonction `couleurPixel` de `scripts/icones.js` au nouveau dessin : les icônes `icon-192.png` et `icon-512.png` sont ensuite générées et commises automatiquement par le workflow « Icones PNG » au premier push (aucun téléversement manuel de fichier binaire).
4. Activer GitHub Pages (Settings → Pages → Branch `main`, dossier racine `/`) ; l'application est alors servie sur `https://ikkiamonrah.github.io/<depot>/`.
5. Créer le dépôt de données (par exemple `donnees-<appli>`) et un jeton fine-grained avec `Contents : Read and write` limité à ce dépôt, puis le renseigner dans Réglages → Synchronisation GitHub.

## Charte graphique (raccourci)

Thème sombre par défaut : fond `#0b0d14` avec halo d'arrière-plan, cartes translucides
`rgba(255,255,255,.045)`, accents violets `#8b5cf6` / `#6366f1`, déclaration `color-scheme`
et focus visible. Toutes les couleurs passent par les variables CSS de `:root` ; le thème
clair redéfinit ces variables sous `[data-theme="light"]`. Aucune couleur en dur dans les
composants : toujours une variable.

## Version actuelle

1.0.2 — cache `modele-appli-1.0.2`. Charte graphique du référentiel publié (surfaces
translucides, halo, focus visible, navigation latérale sur grand écran), fenêtre de
confirmation interne, génération automatique des icônes d'installation.
1.0.1 — menus et visuel normalisés : en-tête standard avec pastille engrenage, bandeau,
listes de réglages, section GitHub après l'export.
