# Application modèle — trame de départ des applications web du projet

Trame standard servant de point de départ aux nouvelles applications web du projet
(Planning Famille, Gestion des tâches, Collection Vinyle partagent ce standard).
Charte graphique commune, composants et modules prêts à l'emploi, conventions de
développement et de publication consolidées.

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

## Composants standard inclus

- **En-tête** : logo, titre, bouton Réglages (icône engrenage).
- **Bandeau de navigation inférieur** + **pied de version** (`Application · version X.Y.Z`, indicateur « hors ligne » intégré).
- **Fenêtre Réglages** au contenu standard : Thème (Sombre / Clair / Système), Synchronisation GitHub, Export et import, Réinitialiser, À propos.
- **Carte « Mise à jour effectuée »** : saut de version, nouveautés lues dans `sw.js`, boutons Plus tard / Recharger.
- **Indicateur hors ligne** : affichage au boot et sur les transitions en ligne, toasts de transition.
- **Toast** unique pour tous les messages.

## Modules standard inclus

- **Synchronisation GitHub** (module commun) : champs Propriétaire, Dépôt des données, Fichier, Jeton d'accès ; options « Récupérer à l'ouverture » et « Sauvegarde auto (5 min) » ; boutons « 📤 Envoyer » et « ↓ Récupérer » en pleine largeur ; envoi uniquement si les données ont changé (anti-doublon de commits) ; silencieuse sans configuration ; API `api.github.com/repos/.../contents/...` (GET pour le SHA, PUT avec SHA). Le jeton fine-grained doit avoir l'accès `Contents : Read and write` sur le dépôt de données.
- **Service worker unifié** : navigation réseau d'abord avec repli hors ligne sur le cache, ressources cache d'abord, installation tolérante (`Promise.allSettled` + `cache: "reload"`), purge des anciens caches, liste CDN optionnelle (inerte si inutilisée).
- **Thème** : sombre par défaut, clair et système, mise à jour dynamique de la balise `meta theme-color` (`#f2f3f8` en clair, `#0b0d14` en sombre).

## Conventions de développement

1. **Versionnement** : format `X.Y.Z`. La constante `APPV` dans `js/app.js`, le pied de page et le cache du service worker (`<application>-<version>`) avancent ensemble. Chaque version porte un commentaire `/* vX.Y.Z : ... */` dans `js/app.js`.
2. **Notes de version** : la constante `NOTES` du `sw.js` décrit les changements de SA version, à mettre à jour à chaque publication. Elle alimente la carte « Mise à jour effectuée ».
3. **Messages de commit** : `Version X.Y.Z : description concise de la modification`.
4. **Export et import** : enveloppe JSON standard `{ "app": ..., "version": ..., "date": ..., "donnees": ... }`.
5. **Aucune boîte de dialogue native** dans les parcours usuels : toasts et fenêtres internes (les fonctions `confirm` ne servent que de garde-fou de confirmation pour les actions destructrices).

## Démarrage d'une nouvelle application

1. Créer le dépôt depuis cette trame, puis renommer l'application dans : `index.html` (titre, en-tête, manifeste), `js/app.js` (`APP`, `APPV`, clés `localStorage`), `manifest.webmanifest`, `sw.js` (`CACHE`).
2. Développer la vue principale dans `<main>` et les vues supplémentaires dans le bandeau de navigation.
3. Générer les icônes `icon-192.png` et `icon-512.png` et les téléverser à la racine via l'interface GitHub (« Add files ») : le connecteur d'automatisation ne peut pas pousser de fichiers binaires. `apple-touch-icon` et le manifeste les référencent déjà.
4. Activer GitHub Pages (Settings → Pages → Branch `main`, dossier racine `/`) ; l'application est alors servie sur `https://ikkiamonrah.github.io/<depot>/`.
5. Créer le dépôt de données (par exemple `donnees-<appli>`) et un jeton fine-grained avec `Contents : Read and write` limité à ce dépôt, puis le renseigner dans Réglages → Synchronisation GitHub.

## Charte graphique (raccourci)

Thème sombre par défaut : fond `#0b0d14`, cartes `#14161f`, accents violets `#8b5cf6` / `#6366f1`,
dégradés de boutons primaires `#8b5cf6 → #6d5ae0`. Toutes les couleurs passent par les variables
CSS de `:root` ; le thème clair redéfinit ces variables sous `[data-theme="light"]`. Aucune couleur
en dur dans les composants : toujours une variable.

## Version actuelle

1.0.0 — cache `modele-appli-1.0.0`. Trame initiale : squelette, charte, réglages, synchronisation
GitHub, carte de mise à jour, indicateur hors ligne, service worker unifié.
