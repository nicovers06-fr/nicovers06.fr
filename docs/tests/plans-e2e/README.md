# Plans de test E2E

[Documentation](../../README.md) · [Exigences](../exigences/README.md) · [Cas détaillés](../cas/README.md)

Chaque plan suit un parcours complet. Exécuter les étapes dans l’ordre et conserver l’état de la session entre deux étapes, sauf lorsqu’un changement de configuration ou un nouvel onglet est indiqué. Utiliser les cas liés pour contrôler les résultats attendus.

## E2E-01 · Explorer la vallée et revenir au parvis

**Préparation** — Ouvrir une nouvelle session de bureau avec souris et clavier. Utiliser une version de recette avec une scène disponible.

| Ordre | Parcours | Cas à contrôler |
| --- | --- | --- |
| 1 | Ouvrir la vallée. Vérifier le départ sur l’étoile, puis prendre en main le regard et les déplacements. | [CT-VIS-01 à CT-VIS-04](../cas/visite.md) |
| 2 | Consulter le panneau et vérifier les repères depuis le parvis. | [CT-SCN-01 et CT-SCN-02](../cas/scene.md) |
| 3 | Quitter le parvis par les pavés, suivre le sentier vers le chalet, puis vérifier le passage devant son mur latéral. | [CT-VIS-05 et CT-VIS-06](../cas/visite.md) |
| 4 | Monter sur le dallage et redescendre en testant le centre et les deux bords du palier, puis remonter sur la terrasse. | [CT-VIS-09 et CT-VIS-14](../cas/visite.md) |
| 5 | Observer les trois portails et le ruisseau depuis la terrasse. | [CT-SCN-03](../cas/scene.md) |
| 6 | Rejoindre le pont, traverser le ruisseau et revenir par le même chemin. | [CT-VIS-10](../cas/visite.md) |
| 7 | Descendre des deux places pavées et de la terrasse du chalet, puis remonter par leurs accès. | [CT-VIS-11](../cas/visite.md) |
| 8 | Revenir à l’étoile par la commande de retour et vérifier la vue initiale. | [CT-VIS-07](../cas/visite.md) |

**Fin attendue** — Le joueur est revenu au point de départ après avoir exploré la carte et identifié les principaux repères.

## E2E-02 · Entrer en VR, explorer et rouvrir une session

**Préparation** — Utiliser Quest Browser ou un émulateur compatible avec les commandes immersives. Préparer un accès HTTPS.

| Ordre | Parcours | Cas à contrôler |
| --- | --- | --- |
| 1 | Ouvrir la visite et entrer en VR dès que le bouton est disponible. | [CT-VR-02](../cas/vr.md) |
| 2 | Avancer, tourner et se téléporter vers un point proche au sol. | [CT-VR-04](../cas/vr.md) |
| 3 | Quitter la session depuis le nouvel emplacement, l’ouvrir de nouveau et regarder le sol à l’arrivée. | [CT-VR-03](../cas/vr.md) |

**Fin attendue** — La seconde session immersive s’ouvre au parvis après une exploration dans la première session.

## E2E-03 · Consulter un ADR et revenir à la visite

**Préparation** — Ouvrir le site statique depuis un navigateur avec souris et clavier.

| Ordre | Parcours | Cas à contrôler |
| --- | --- | --- |
| 1 | Partir de `/docs/`, traverser une spécification et ouvrir l’ADR sur les collisions. | [CT-DOC-01](../cas/documentation.md), partie navigation |
| 2 | Explorer le diagramme à la souris, à la molette et au clavier, puis le recentrer. | [CT-DOC-03 à CT-DOC-05](../cas/documentation.md) |
| 3 | Ouvrir l’ADR directement dans un nouvel onglet et répéter la consultation en fenêtre étroite. | [CT-DOC-02 et CT-DOC-06](../cas/documentation.md) |
| 4 | Revenir à l’index puis à la vallée et attendre la fin du chargement. | [CT-DOC-01](../cas/documentation.md), partie retour, puis [CT-VIS-01](../cas/visite.md) |

**Fin attendue** — Le visiteur peut parcourir l’ADR et son diagramme, puis retrouver la vallée.

## E2E-04 · Vérifier les parcours sans VR et en cas d’échec

**Préparation** — Disposer d’un navigateur de bureau sans VR immersive et d’une version de recette où la scène est indisponible, en plus de la version normale.

| Ordre | Parcours | Cas à contrôler |
| --- | --- | --- |
| 1 | Ouvrir la version normale et vérifier que la visite de bureau fonctionne sans VR. | [CT-VR-01](../cas/vr.md) |
| 2 | Dans un autre onglet, ouvrir la version où la scène est indisponible et observer le message. | [CT-VIS-08](../cas/visite.md) |
| 3 | Rouvrir la version normale et confirmer que la vallée est de nouveau accessible et que le départ se fait sur l’étoile. | [CT-VIS-01 et CT-VIS-02](../cas/visite.md) |

**Fin attendue** — La version normale reste utilisable sans casque, et la session où le chargement échoue affiche un état explicite.

## Rapport de recette

Pour chaque plan, relever la version, l’URL, le navigateur ou casque, la date et les cas exécutés. Un plan est réussi lorsque tous les contrôles prévus sont réussis. Reporter séparément les échecs, blocages et cas non exécutés, avec l’étape concernée et le résultat observé. Conserver une capture ou une vidéo quand elle aide à reproduire un écart.


## Automatisation

Les [scénarios Gherkin](../../../tests/e2e/features) couvrent le déplacement et le retour à la vue d’arrivée sur ordinateur, la traversée du pont dans les deux sens, la remontée sur les deux places pavées et la terrasse du chalet, l’ouverture et la réouverture d’une session VR émulée, la navigation dans les ADR et les commandes des diagrammes, ainsi que l’absence de VR et un échec de chargement.

La position exacte sur l’étoile, l’inspection du décor, le passage des joints, le blocage devant un mur, les passages au palier et les commandes de déplacement en VR restent des contrôles de recette manuelle. Consulter les [commandes de test](../../../README.md#tests) pour lancer les suites.
