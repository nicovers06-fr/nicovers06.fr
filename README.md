# Portfolio XR · Vallée alpine

Application WebXR avec Meta Immersive Web SDK (IWSDK) 1.1.0. Elle démarre au centre de la rose des vents du parvis, face au sentier. Le bouton **Retour au parvis** replace le visiteur à ce point.

## Lancer en local

Avec Node.js 22.12+ ou 24 et npm, depuis ce dossier

```sh
npm ci
npm run dev
```

Sur ordinateur, cliquer dans la scène pour regarder à la souris, se déplacer avec ZQSD, WASD ou les flèches, puis utiliser Échap pour relâcher la souris.

Sur Quest Browser, ouvrir une version hébergée en HTTPS, puis sélectionner **Entrer en VR**. La locomotion immersive utilise les commandes IWSDK.

## Compiler

```sh
npm run build
npm run preview
```

Publier le contenu de `dist/` sur un hébergement statique HTTPS pour WebXR.

## Scène

`public/assets/vallee.glb` contient la version web compressée Meshopt, avec les couleurs des matériaux Blender et la texture du plan intégrée. `public/assets/spawn.json` contient les coordonnées du point de départ en mètres dans le repère glTF, axe Y vertical.

Le FBX séparé contient les maillages, caméras, éclairages et la texture intégrée du panneau. Le fichier Blender reste la source pour éditer les matériaux procéduraux. Les trois ouvertures de portail sont libres et l’eau du ruisseau est plate.
