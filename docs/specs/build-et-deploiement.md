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

`dev` lance le serveur de développement de la visite. `build` exécute `tsc --noEmit`, produit les fichiers statiques avec Vite, puis compile la documentation Markdown et les SVG Mermaid avant de générer le service worker. `preview` sert le résultat déjà compilé pour une vérification locale.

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

Le service worker s’active automatiquement une fois ses ressources en cache et la version du document HTML vérifiée. La visite affiche un bouton **Rafraîchir** si la page utilise une autre version. Le rechargement utilise le document HTML associé au worker actif, y compris si le serveur renvoie encore un document plus ancien.

## Aperçus de partage

Le HTML de la page d’accueil contient les métadonnées Open Graph et X. Open Graph déclare le logo carré, le logo horizontal, le logo vertical, puis le panorama. La carte grand format de X utilise le panorama JPEG 1200 × 630. Les images sont servies depuis /assets/social/ et les balises utilisent des URL HTTPS absolues.

## Publication automatisée

Le [workflow GitHub Actions](../../.github/workflows/test-and-deploy.yml) s’exécute sur les envois vers main et peut être lancé manuellement depuis cette branche. Il lance Vitest et les scénarios Cucumber avec Playwright, génère les rapports Markdown et les conserve en artefact. Après réussite des tests, le build transforme la documentation et les rapports en HTML dans dist/docs/. Le workflow transfère ensuite dist/ par SCP et remplace le répertoire cible configuré dans les secrets GitHub.

## Vérification avant mise en ligne

- Ouvrir le build servi par `npm run preview` et vérifier que le GLB et le fichier de spawn se chargent.
- Tester le départ sur l’étoile, le déplacement et le bouton de retour au parvis.
- Sur l’hébergement HTTPS, vérifier depuis Quest Browser que le bouton VR s’active et qu’une session démarre.
