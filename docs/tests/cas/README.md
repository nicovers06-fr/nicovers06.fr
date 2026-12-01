# Cas de tests fonctionnels

[Documentation](../../README.md) · [Exigences](../exigences/README.md) · [Plans E2E](../plans-e2e/README.md)

Chaque cas porte le préfixe `CT-` suivi de l’identifiant de son exigence. Les cas sont utilisables seuls. Les plans E2E les reprennent dans un ordre qui correspond à un parcours utilisateur.

| Série | Cas | Configuration |
| --- | --- | --- |
| [Visite sur ordinateur](visite.md) | CT-VIS-01 à CT-VIS-11 et CT-VIS-14 à CT-VIS-15 | Navigateur de bureau, souris et clavier |
| [Visite tactile](visite.md) | CT-VIS-12 à CT-VIS-13 | Navigateur tactile |
| [Visite immersive](vr.md) | CT-VR-01 à CT-VR-05 | Navigateur sans VR, puis Quest Browser ou émulateur avec contrôleurs |
| [Décor et orientation](scene.md) | CT-SCN-01 à CT-SCN-03 | Visite chargée, à partir du parvis |
| [Documentation web](documentation.md) | CT-DOC-01 à CT-DOC-06 | Site statique compilé, navigateur de bureau |

Pour chaque cas, relever la version testée, le navigateur ou casque, le résultat et toute preuve utile. Utiliser **Réussi**, **Échoué**, **Bloqué** ou **Non exécuté**. Un cas est bloqué lorsqu’un prérequis empêche de le dérouler. Ces fiches décrivent la recette à exécuter.
