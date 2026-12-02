<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/assets/logos/blanc-horizontal.png">
  <img src="public/assets/logos/noir-horizontal.png" alt="Logo nicovers06.fr" width="480">
</picture>

# Portfolio XR · Vallée alpine

![Vue panoramique de la vallée alpine, du parvis aux portails, avec le chalet et le pont sur la rivière.](docs/assets/vallee-alpine.webp)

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

## Documentation

Le build génère les pages de [`docs/`](docs/README.md) dans `dist/docs/` et convertit les diagrammes Mermaid en SVG. La documentation se consulte à `/docs/` sur le site statique ou en ouvrant `dist/docs/index.html`.

La conversion utilise Chromium pendant la compilation. Le script détecte le navigateur installé par Puppeteer ou le Chromium du système. Si nécessaire, lancer `npx puppeteer browsers install chrome` ou renseigner `PUPPETEER_EXECUTABLE_PATH` avec le chemin du navigateur. Dans le conteneur cloud où le bac à sable de Chromium est indisponible, lancer le build ainsi, à partir des Markdown du dépôt.

```sh
XDG_CONFIG_HOME=/tmp XDG_CACHE_HOME=/tmp PUPPETEER_NO_SANDBOX=1 npm run build
```


## Scène

`public/assets/vallee.glb` contient la version web compressée Meshopt, avec les couleurs des matériaux Blender et la texture du plan intégrée. `public/assets/spawn.json` contient les coordonnées du point de départ en mètres dans le repère glTF, axe Y vertical.

Le FBX séparé contient les maillages, caméras, éclairages et la texture intégrée du panneau. Le fichier Blender reste la source pour éditer les matériaux procéduraux. Les trois ouvertures de portail sont libres et l’eau du ruisseau est plate.


## Tests

```sh
npm run test:unit
npx playwright install chromium
npm run test:e2e
```

Vitest vérifie la lecture du point de départ et les commandes de déplacement. Les scénarios Gherkin en français se trouvent dans `tests/e2e/features/`. Cucumber exécute leurs étapes avec Playwright sur le build statique de recette, généré dans `.test-results/site/`. Les scénarios du parvis et du pont vérifient la position et l’orientation du joueur à pas de simulation fixes. Ces commandes de recette sont disponibles uniquement dans ce build. Un serveur local est lancé et arrêté par le test. La VR utilise un Quest 3 émulé avec IWER. Les scénarios `@rendered` vérifient le rendu WebGL sur ordinateur et en VR. Les autres chargent la scène et testent les commandes, les collisions ou l’interface avec la simulation active et le dessin WebGL désactivé.

Sur la machine cloud, utiliser le Chromium installé pour Playwright et les mêmes options de compilation Mermaid que pour le build.

```sh
XDG_CONFIG_HOME=/tmp XDG_CACHE_HOME=/tmp PUPPETEER_NO_SANDBOX=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e
```

Pour rejouer un parcours après compilation, utiliser par exemple `npx cucumber-js --config cucumber.mjs --tags @E2E-03` avec les paramètres Chromium adaptés à la machine.

Les [plans de recette](docs/tests/plans-e2e/README.md) détaillent les contrôles à compléter en test manuel, notamment l’inspection du décor, les collisions et les déplacements sur casque.

### Rapports de tests

Les rapports Markdown sont générés dans `docs/tests/rapports/` à partir des résultats JSON. Git ignore les deux dossiers de résultats. Le build ajoute les pages HTML sous `/docs/tests/rapports/` et un lien depuis l’index de la documentation lorsqu’un rapport existe.

```sh
mkdir -p .test-results
npm run test:unit -- --reporter=json --outputFile=.test-results/unit.json
npm run test:e2e -- --format json:.test-results/e2e.json
npm run test:reports
npm run build
```

Sur la machine cloud, appliquer aux commandes de build et E2E les variables Chromium indiquées plus haut. Si une suite échoue, lancer quand même `npm run test:reports` pour consulter le détail. La commande produit les rapports avant de signaler l’échec.

### Déploiement GitHub Actions

Le workflow **Tester et déployer** se lance à chaque push sur `main` et peut être déclenché manuellement sur cette branche. Il lance les deux suites, conserve leurs rapports Markdown en artefact GitHub Actions et déploie le build final après leur réussite.

Configurer les secrets suivants dans **Settings → Secrets and variables → Actions**.

| Secret | Valeur attendue |
| --- | --- |
| `SCP_HOST` | Hôte SSH joignable depuis le runner GitHub |
| `SCP_USERNAME` | Compte SSH avec accès en écriture à la destination |
| `SCP_PASSWORD` | Mot de passe SSH du compte |
| `SCP_TARGET` | Chemin du répertoire distant servi par l’hébergement |

Le transfert utilise le port SSH standard 22. À chaque déploiement, SCP supprime entièrement le répertoire défini par `SCP_TARGET` avant d’y extraire le contenu de `dist/`. Utiliser un dossier dédié au site, car tous les fichiers présents dans ce dossier seront supprimés.

## Catalogue de karaoké

Les MP4 H.264/AAC et le fichier `catalogue.json` se trouvent dans
`public/assets/karaoke-local/`. Dans le catalogue, renseigner `title`
pour le titre affiché et recherché, et `file` pour le nom du MP4.
L’ordre du tableau détermine l’ordre d’affichage.

Sur le panneau à côté du chalet, chercher un titre avec le clavier de l’écran,
puis sélectionner un résultat à l’aide du viseur en flat ou d’une manette en VR.
La vidéo se lit directement sur le panneau, avec les commandes Lecture et Pause.

**Activer le micro** sur le panneau demande l’autorisation du navigateur.
Le retour de voix et sa légère réverbération montent progressivement sous
quatre mètres au sol du micro de scène, en flat comme en VR. **Couper le micro**
libère le périphérique.
