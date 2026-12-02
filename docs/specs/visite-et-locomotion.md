# Visite et locomotion

[Documentation](../README.md) · [Code de la visite](../../src/main.ts) · [ADR sur le spawn et les collisions](../adrs/0003-spawn-et-collisions.md)

## Démarrage et point d’arrivée

L’application affiche un état de chargement pendant la lecture de `spawn.json`, le chargement du GLB et la préparation du rendu et des collisions. Si l’initialisation échoue, une erreur apparaît dans la zone d’état.

La position de départ actuelle est `[-1.8, 0.3679, 10.0]` en mètres dans le repère glTF, avec Y vertical. Elle place le joueur au centre de la rose des vents du parvis, orienté vers le sentier. La caméra sur ordinateur se situe à 1,65 m au-dessus de l’origine du joueur, avec une légère inclinaison vers le sol. Le bouton **Retour au parvis** replace le joueur au point de départ et rétablit cette orientation. L’entrée en session immersive réapplique aussi le point de départ.

## Commandes

| Mode | Commandes disponibles |
| --- | --- |
| Ordinateur | Cliquer dans la scène pour capturer la souris, regarder à la souris, se déplacer avec ZQSD, WASD ou les flèches, appuyer sur Échap pour libérer la souris |
| Mobile | Glisser depuis la moitié gauche pour se déplacer. Glisser depuis la moitié droite pour lever ou baisser le regard et tourner la caméra. Les deux commandes peuvent être utilisées ensemble. |
| VR | Sélectionner **Entrer en VR** sur un navigateur compatible. IWSDK gère le déplacement, la rotation et la téléportation depuis les commandes immersives. Le saut est désactivé. |

Le bouton **Entrer en VR** apparaît uniquement quand le navigateur confirme la prise en charge d’une session `immersive-vr`, quel que soit le casque compatible. En déploiement, cette fonction nécessite un navigateur WebXR et un contexte HTTPS. Le mode ordinateur reste accessible sans casque. En VR, la scène est rendue avec une passe par œil. Si le navigateur refuse la session ou si le rendu stéréo ne démarre pas, la visite affiche un message et permet de réessayer.

En mode flat, le viseur central met en évidence les liens de la pancarte de présentation à trois mètres ou moins, si le lien est visible. Sur ordinateur, cliquer après avoir capturé la souris. Sur mobile, toucher la scène sans glisser. Le lien GitHub ou LinkedIn s’ouvre dans un nouvel onglet.
En VR, viser un lien avec une manette et appuyer sur la gâchette. Le viseur central est masqué et la portée de trois mètres se mesure depuis la manette. Le rayon devient visible à la rencontre d’une surface indexée pour l’interaction. Il s’arrête au premier obstacle et change de couleur sur une action accessible. Le viseur flat et les manettes affichent également les fiches des portails renseignés au survol.

Les joysticks tactiles restent invisibles tant que les doigts restent immobiles. Chaque cercle se centre sur le toucher initial et conserve sa position et son diamètre. Le bouton mobile reste dans le cercle et l’intensité de la commande augmente avec son écart au centre. La moitié du toucher initial détermine la commande jusqu’au relâchement, même quand le doigt traverse le milieu de l’écran.

## Sol et obstacles

Le groupe de collision invisible comprend le relief, les sentiers, les marches, le tablier du pont, les terrasses, les greens et l’enveloppe du chalet. Des surfaces continues couvrent les joints des deux places pavées. Leur collision rejoint le terrain là où le sol est proche du bord. Une pente de collision relie les marches dégagées du chalet à sa terrasse et un sol continu couvre les joints des planches. Les vitrages de la devanture arrêtent le joueur. Une crête rocheuse continue ferme le terrain au pied des montagnes. L’escalier en pierre remplace le dernier tronçon du sentier et débouche au niveau des portails. Sa surface de collision suit la pente des marches et s’élargit jusqu’au palier, au même niveau que le dallage. Un chemin latéral relie le sentier principal au pont. Les accès remontent jusqu’au tablier et la surface de collision continue couvre les joints des planches. Sur ordinateur, un rayon horizontal contrôle les obstacles et un rayon descendant recherche le sol du prochain pas. Si une marche ou un rebord d’au plus 60 cm se trouve dans la direction du déplacement, le joueur remonte automatiquement. La caméra accompagne le franchissement vers le haut. Sur les pentes et les marches, la vitesse horizontale reste la même que sur un chemin plat. En VR, les mêmes surfaces sont enregistrées auprès de `LocomotionEnvironment`.

## Vérification manuelle

1. Charger l’application et vérifier que la première vue part du centre de l’étoile, face au sentier.
2. Avancer depuis le parvis, orienter la caméra, puis cliquer sur **Retour au parvis**. Vérifier le retour à la position et à l’orientation initiales.
3. Suivre le sentier jusqu’aux marches en pierre. Monter et continuer jusqu’au centre de la terrasse, puis redescendre vers le sentier. Refaire le passage au sommet par les bords gauche et droit du palier.
4. Sur Quest Browser ou avec un émulateur WebXR, entrer en VR et vérifier que la session place le joueur au parvis.
