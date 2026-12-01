# Build et déploiement

[Documentation](../README.md) · [Scripts npm](../../package.json) · [Configuration Vite](../../vite.config.ts)

## Commandes

Depuis la racine du dépôt, utiliser Node.js 22.12+ ou 24 et npm.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

`dev` lance le serveur de développement de la visite. `build` exécute `tsc --noEmit`, produit les fichiers statiques avec Vite, puis compile la documentation Markdown et les SVG Mermaid. `preview` sert le résultat déjà compilé pour une vérification locale.

## Sortie à publier

```text
dist/
├── index.html
├── manifest.webmanifest
├── sw.js
├── assets/
│   ├── index-<hash>.js
│   ├── index-<hash>.css
│   ├── spawn.json
│   ├── vallee.glb
│   └── modules, décodeurs, workers et polices du SDK
└── docs/
    ├── index.html
    ├── specs/
    ├── adrs/
    └── _assets/
```

Publier tout le contenu de `dist/` en conservant cette structure. Vite utilise une base relative `./`, ce qui permet de servir le site depuis la racine ou un sous-répertoire. Les fichiers sources Blender et FBX se trouvent dans `exports/`, en dehors du répertoire public. La compilation utilise les ressources web présentes dans `public/assets/`.

La documentation est accessible sous `/docs/`. Ses pages et les SVG sont prêts à servir dès la fin de la compilation. Les diagrammes se parcourent à la souris ou au clavier via un script local. Consulter les [prérequis Chromium du build](../../README.md#documentation).

## Application installable et hors ligne

Sur HTTPS, le service worker prépare la visite et la documentation pour un usage hors ligne dès la première ouverture en ligne. Les vidéos du karaoké sont enregistrées individuellement à la sélection. Elles restent lisibles hors ligne une fois leur téléchargement terminé.

Une nouvelle version du service worker s’active dès que ses fichiers sont disponibles. La visite en cours affiche alors un bouton « Rafraîchir » pour charger la nouvelle version.

## Vérification avant mise en ligne

- Ouvrir le build servi par `npm run preview` et vérifier que le GLB et le fichier de spawn se chargent.
- Tester le départ sur l’étoile, le déplacement et le bouton de retour au parvis.
- Sur l’hébergement HTTPS, vérifier depuis Quest Browser que le bouton VR s’active et qu’une session démarre.
