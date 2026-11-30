# Documentation de Portfolio XR

Portfolio XR est une visite WebXR d’une vallée alpine. Le visiteur commence au centre de la rose des vents du parvis, puis explore la scène sur ordinateur ou en VR.

## Spécifications

Les spécifications décrivent le comportement actuel et les vérifications à refaire après une modification.

| Document | Contenu |
| --- | --- |
| [Visite et locomotion](specs/visite-et-locomotion.md) | Démarrage, point d’arrivée, commandes et collisions |
| [Scène et ressources 3D](specs/scene-et-ressources.md) | Organisation du décor, fichiers éditables et contrat d’export |
| [Build et déploiement](specs/build-et-deploiement.md) | Commandes, arborescence de sortie et vérification du site |

## Tests fonctionnels

- [Exigences de tests](tests/exigences/README.md) pour la visite, la VR, le décor et la documentation web.
- [Cas de tests](tests/cas/README.md) avec les étapes et les critères de réussite par exigence.
- [Plans de test E2E](tests/plans-e2e/README.md) pour dérouler des parcours complets.

## Décisions d’architecture

Les ADR expliquent les choix qui structurent l’implémentation et leurs conséquences.

| ADR | Décision |
| --- | --- |
| [0001 · Runtime WebXR et build statique](adrs/0001-runtime-webxr-et-build-statique.md) | Utiliser Meta IWSDK avec TypeScript et Vite |
| [0002 · Source Blender et formats de diffusion](adrs/0002-source-blender-et-formats.md) | Conserver le `.blend` et le FBX dans le dépôt et charger un GLB compressé sur le web |
| [0003 · Spawn et surfaces de locomotion](adrs/0003-spawn-et-collisions.md) | Configurer le spawn à partir de la scène et fournir un sol continu sous les pavés |

Pour installer et lancer le projet, consulter le [README du dépôt](../README.md).
