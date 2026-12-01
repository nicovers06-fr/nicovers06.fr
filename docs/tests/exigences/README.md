# Exigences de tests fonctionnels

[Documentation](../../README.md) · [Visite et locomotion](../../specs/visite-et-locomotion.md) · [Scène et ressources 3D](../../specs/scene-et-ressources.md)

Ces scénarios décrivent des résultats observables dans la version actuelle de Portfolio XR. Chaque ligne est une exigence vérifiable. Pour relever un résultat, noter l’identifiant, le navigateur ou le casque, puis le résultat obtenu. Cette page définit les tests à exécuter.

## Conditions de recette

- **Visite sur ordinateur** — ouvrir la visite dans un navigateur de bureau avec une souris et un clavier.
- **Visite immersive** — utiliser Quest Browser avec les contrôleurs ou un émulateur WebXR. Identifier le matériel utilisé dans le résultat.
- **Documentation** — ouvrir `/docs/` sur la version statique générée avec une fenêtre large, puis répéter les contrôles de lisibilité avec une fenêtre étroite.
- **Échec de chargement** — utiliser une version de recette où la scène est indisponible pour la session de test.

## Visite sur ordinateur

| ID | Action | Résultat attendu |
| --- | --- | --- |
| VIS-01 | Ouvrir la visite et attendre son chargement. | Un message de chargement apparaît au démarrage. Une fois la vallée disponible, la scène et l’aide aux commandes s’affichent et le bouton **Retour au parvis** devient utilisable. |
| VIS-02 | Dès l’arrivée, regarder vers le sol puis relever la vue. | Le joueur se trouve au centre de la rose des vents du parvis. La vue initiale est orientée vers le sentier. |
| VIS-03 | Cliquer dans la scène, bouger la souris, appuyer sur Échap, puis bouger de nouveau la souris. | La vue tourne pendant la capture de la souris. Après Échap, le pointeur est libéré et déplacer la souris ne fait plus tourner la vue. |
| VIS-04 | Depuis une zone dégagée, avancer, reculer et se déplacer de côté avec les flèches. Répéter avec les touches de déplacement adaptées au clavier. | Le joueur se déplace dans le sens demandé par rapport à la vue. Relâcher les touches arrête le déplacement demandé. |
| VIS-05 | Quitter le centre du parvis en direction du sentier, en traversant plusieurs joints entre les pavés. | Le joueur reste au niveau du sol pendant la traversée des joints. |
| VIS-06 | Avancer face à un mur latéral plein du chalet. | Le joueur s’arrête devant le mur. |
| VIS-07 | S’éloigner du parvis, changer l’orientation du regard, libérer la souris si nécessaire, puis cliquer sur **Retour au parvis**. | Le joueur revient au centre de la rose des vents et retrouve la vue initiale vers le sentier. |
| VIS-08 | Ouvrir la visite dans la configuration où la scène est indisponible. | Un message **Impossible de charger la vallée** s’affiche et la visite ne passe pas à l’état prêt. |
| VIS-09 | Monter l’escalier en pierre depuis le sentier, traverser le palier au centre puis près de chaque bord, et redescendre. | Le joueur atteint le dallage et peut continuer jusqu’au centre de la terrasse. Les trois passages restent franchissables dans les deux sens, sans arrêt au raccord ni chute sous le dallage. |
| VIS-10 | Quitter le sentier principal par l’accès au pont, traverser le ruisseau, puis revenir par le pont. | Le joueur monte sur le tablier depuis chaque rive et rejoint la rive opposée sans tomber entre les planches ni rester bloqué à un raccord. |
| VIS-11 | Descendre des deux places à rose des vents et de la terrasse du chalet, puis remonter à pied. | Le joueur franchit le raccord à la remontée et retrouve la surface de départ sur les trois accès. |
| VIS-14 | Monter l’escalier du belvédère au clavier et comparer la vitesse d’avance avec celle du sentier. | La montée garde la vitesse horizontale habituelle. Le joueur rejoint le dallage sans bond en avant. |
| VIS-15 | Avancer contre une vitre du chalet puis contre le relief au pied des montagnes. | La vitre arrête le joueur. Le relief rocheux ferme la limite du terrain et le joueur ne tombe pas dans le vide. |

## Visite tactile

| ID | Action | Résultat attendu |
| --- | --- | --- |
| VIS-12 | Toucher la moitié gauche sur mobile, glisser au-delà du rayon du joystick et franchir le milieu, puis relâcher. | Le joystick apparaît au premier glissement et reste centré sur le toucher initial. Le bouton mobile reste dans le cercle. Le geste déplace le joueur, puis le joystick disparaît et le joueur s’arrête au relâchement. |
| VIS-13 | Glisser depuis la moitié droite dans les deux axes, puis utiliser les deux moitiés avec deux doigts. | Le joystick droit oriente la caméra dans les deux axes. Franchir le milieu conserve la fonction du geste, et les deux commandes peuvent agir simultanément. |

## Visite immersive

| ID | Action | Résultat attendu |
| --- | --- | --- |
| VR-01 | Ouvrir la visite dans un navigateur sans prise en charge de la VR immersive. | Le bouton **Entrer en VR** reste masqué. La visite sur ordinateur ou sur mobile reste utilisable. |
| VR-02 | Sur un navigateur compatible, attendre le chargement puis choisir **Entrer en VR**. | Le bouton devient disponible et son activation ouvre la visite en immersion au centre du parvis. |
| VR-03 | Se déplacer après le chargement, entrer en VR, quitter la session, puis entrer de nouveau en VR. | À chaque ouverture de la session immersive, le joueur repart depuis la rose des vents. |
| VR-04 | Depuis le parvis, avancer dans une zone dégagée, tourner et viser une zone de sol proche pour s’y téléporter avec les contrôleurs. | Le déplacement et la rotation répondent aux commandes. Une téléportation acceptée place le joueur sur la zone de sol visée. |
| VR-05 | Refuser la demande de session immersive depuis le navigateur. | La visite indique que la VR n’a pas démarré et le bouton permet une nouvelle tentative. |

## Décor et orientation

| ID | Action | Résultat attendu |
| --- | --- | --- |
| SCN-01 | Explorer la vallée depuis le parvis et identifier ses points de repère. | Le chalet, la scène de karaoké, les trois greens avec leurs drapeaux, le ruisseau, la passerelle et la terrasse des portails sont visibles. |
| SCN-02 | Lire le plan près du parvis et comparer ses repères avec les lieux environnants. | Le plan identifie le parvis, le chalet, le karaoké, le mini-golf, la passerelle et les portails. Le repère « Vous êtes ici » correspond au panneau. Le banc voisin est orienté vers le parvis. |
| SCN-03 | Observer les portails depuis la terrasse et le ruisseau depuis un point haut. | Les trois cadres ont chacun une ouverture libre et le ruisseau présente une surface plane. |

Le mini-golf et le karaoké servent de décor dans cette version. Les interactions de jeu, les effets de portail et l’animation de l’eau pourront faire l’objet d’exigences lorsque ces fonctions seront disponibles.

## Documentation web

| ID | Action | Résultat attendu |
| --- | --- | --- |
| DOC-01 | Ouvrir `/docs/`, suivre un lien vers une spécification puis un lien vers un ADR. Revenir à l’index par la navigation. | Chaque lien ouvre le bon document et la navigation indique la page courante. Le lien **Ouvrir la visite** revient à la vallée. |
| DOC-02 | Ouvrir directement la page web d’un ADR qui contient un diagramme. | Le texte et le diagramme sont visibles dès l’ouverture, sans avoir à passer par l’index. |
| DOC-03 | Sur un diagramme centré à 100 %, cliquer sur **Zoomer**, puis **Dézoomer**. Répéter avec la molette au-dessus du diagramme. | Le diagramme grandit et rétrécit selon la commande. Le pourcentage affiché suit le zoom. Avec la molette, le zoom se fait autour de la position du pointeur. |
| DOC-04 | Faire glisser un diagramme à la souris, relâcher le bouton, puis cliquer sur **Recentrer**. | Le diagramme suit le glissement, s’arrête au relâchement et revient centré à 100 % avec **Recentrer**. |
| DOC-05 | Atteindre un diagramme au clavier puis utiliser **+**, **−**, les flèches et **Début**. | Les touches contrôlent le zoom et le déplacement du diagramme focalisé. La touche **Début** rétablit la position centrée à 100 %. |
| DOC-06 | Ouvrir la documentation dans une fenêtre étroite et atteindre un ADR avec un diagramme. | La navigation, le titre, le texte et les commandes du diagramme restent accessibles. |
