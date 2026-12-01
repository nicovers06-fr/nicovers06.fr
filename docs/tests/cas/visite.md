# Cas de tests · Visite sur ordinateur

[Index des cas](README.md) · [Exigences](../exigences/README.md)

Utiliser un navigateur de bureau avec souris et clavier et une version accessible du site. Pour un cas qui vérifie le premier démarrage, ouvrir la visite dans un nouvel onglet. Pour les déplacements, attendre que **Retour au parvis** soit actif.

| Cas | État de départ et étapes | Critère de réussite |
| --- | --- | --- |
| CT-VIS-01 | Ouvrir la visite. Observer la zone d’état pendant l’attente. Lorsque la scène apparaît, relever l’aide et l’état du bouton de retour. | Le chargement est signalé, puis le message disparaît. Le décor et l’aide s’affichent et **Retour au parvis** devient actif. |
| CT-VIS-02 | Ouvrir la visite et observer la vue avant de bouger. Cliquer dans la scène et incliner le regard vers le sol en restant immobile. | Le sentier est dans l’axe de la vue initiale. L’étoile est sous le joueur, à son centre. |
| CT-VIS-03 | Cliquer sur une zone dégagée de la scène. Déplacer la souris à droite puis vers le haut. Appuyer sur Échap et répéter le mouvement. | Le regard tourne pendant la capture. Après Échap, le pointeur est visible et le regard reste fixe quand le pointeur se déplace. |
| CT-VIS-04 | Sur le parvis, viser un repère fixe. Appuyer successivement sur chaque flèche en relâchant entre deux actions. Refaire avec ZQSD sur AZERTY ou WASD sur QWERTY. | Le joueur avance, recule et se déplace latéralement selon la vue. Après relâchement, la translation commandée cesse. |
| CT-VIS-05 | Revenir au parvis, regarder légèrement vers le sol et marcher vers la sortie du parvis en franchissant plusieurs joints. | Le joueur franchit les joints et rejoint le sentier sans passer sous les pavés. |
| CT-VIS-06 | Rejoindre le chalet, se placer devant une section pleine d’un mur latéral, puis maintenir la commande d’avance à angle droit. | Le joueur atteint le mur et s’arrête de ce côté malgré la commande maintenue. |
| CT-VIS-07 | Marcher jusqu’au sentier et tourner le regard vers le mini-golf. Libérer la souris avec Échap si nécessaire et cliquer sur **Retour au parvis**. Regarder le sol pour confirmer la position. | Dès le retour, la vue retrouve le sentier. L’étoile est sous le joueur et le bouton reste utilisable. |
| CT-VIS-08 | Dans une version de recette où la vallée est indisponible, ouvrir la visite et attendre le résultat du chargement. Revenir ensuite à la version normale. | Le message commence par **Impossible de charger la vallée** et **Retour au parvis** reste désactivé. |
| CT-VIS-09 | Suivre le sentier jusqu’au pied des marches. Monter droit dans l’axe du portail central et continuer jusqu’à la rose des vents de la terrasse. Faire demi-tour et redescendre jusqu’au sentier. Refaire la montée et la descente en passant près du bord gauche puis du bord droit du palier, tout en restant sur les dalles visibles. | La jonction entre les marches et le dallage se franchit dans les deux sens, au centre comme de chaque côté. Le joueur peut avancer après la dernière marche et conserve son appui sur la terrasse. Aucun arrêt au raccord ni chute sous le dallage. |
| CT-VIS-10 | Depuis le parvis, suivre le sentier jusqu’à l’embranchement du pont. Tourner vers le pont, avancer jusqu’au bout du chemin sur l’autre rive, faire demi-tour et revenir au sentier principal. | Le joueur franchit les deux raccords, traverse le tablier et atteint l’autre rive dans les deux sens. Il reste au-dessus du ruisseau pendant la traversée. |
| CT-VIS-11 | Descendre du parvis côté sentier, puis répéter côté ouest. Refaire l’aller-retour par les marches du belvédère des portails et par les marches devant le chalet. Utiliser les touches de déplacement pour remonter. | Les deux roses des vents et la terrasse du chalet sont de nouveau accessibles après la descente. Le joueur retrouve la hauteur de chacune des trois surfaces. |
| CT-VIS-14 | Suivre le sentier puis monter l’escalier du belvédère en maintenant la même commande de déplacement. | L’allure reste régulière sur les marches et le joueur atteint le dallage sans accélération horizontale. |
| CT-VIS-15 | Marcher vers un panneau vitré depuis la terrasse du chalet. Refaire le contrôle devant la crête au pied des montagnes. | Le joueur peut s’approcher, mais s’arrête devant la vitre ou la roche. Le sol reste continu au pied des montagnes. |

## Visite tactile

| Cas | État de départ et étapes | Critère de réussite |
| --- | --- | --- |
| CT-VIS-12 | Sur mobile, ouvrir la visite. Toucher la moitié gauche sans glisser, puis glisser en diagonale au-delà du rayon en passant dans la moitié droite. Relâcher. | Un toucher immobile laisse le joystick masqué. Il apparaît pendant le glissement, centré sur le toucher initial. Le bouton reste entièrement dans le cercle. Le joueur avance dans le sens du geste et s’arrête au relâchement. |
| CT-VIS-13 | Glisser depuis la moitié droite vers le haut et la droite, puis vers le bas et la gauche. Franchir le milieu sans relâcher. Refaire le geste en utilisant aussi le joystick gauche avec un second doigt. | Le regard suit le geste commencé à droite. Le joystick gauche agit indépendamment sur le déplacement. Les deux joysticks disparaissent au relâchement. |
