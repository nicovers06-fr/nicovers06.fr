# Cas de tests · Documentation web

[Index des cas](README.md) · [Exigences](../exigences/README.md)

Ouvrir la version statique du site. Pour un geste qui part d’un diagramme centré, cliquer d’abord sur **Recentrer**. Utiliser une souris avec molette pour CT-DOC-03 et CT-DOC-04.

| Cas | État de départ et étapes | Critère de réussite |
| --- | --- | --- |
| CT-DOC-01 | Ouvrir `/docs/`. Choisir **Visite et locomotion**, puis le lien vers l’ADR sur le spawn. Revenir à l’index via la navigation, puis cliquer sur **Ouvrir la visite**. | Les titres correspondent aux liens suivis. La page courante est mise en évidence et le dernier lien ouvre la vallée. |
| CT-DOC-02 | Dans un nouvel onglet, ouvrir directement `/docs/adrs/0003-spawn-et-collisions.html`. Lire le titre puis repérer le diagramme d’initialisation. | L’ADR et son diagramme s’affichent dans ce nouvel onglet. |
| CT-DOC-03 | Partir de 100 %. Cliquer sur **Zoomer** puis **Dézoomer**. Placer ensuite le pointeur près d’un nœud excentré et utiliser la molette dans les deux sens. | Les boutons font successivement passer l’affichage à 125 % puis 100 %. La molette agrandit et réduit visiblement le dessin autour du pointeur et met à jour le pourcentage. |
| CT-DOC-04 | Zoomer une fois. Faire glisser le dessin vers la droite et vers le bas, relâcher, puis déplacer la souris sans cliquer. Cliquer sur **Recentrer**. | Le dessin suit le glissement, reste immobile après le relâchement et revient au centre à 100 % au recentrage. |
| CT-DOC-05 | Avec la touche Tab, atteindre la zone du diagramme et vérifier le focus visible. Utiliser **+**, **−**, les flèches, puis **Début**. | Les commandes agissent sur le diagramme focalisé et **Début** restaure le cadrage initial à 100 %. |
| CT-DOC-06 | Réduire la largeur de la fenêtre à environ 375 px, ouvrir `/docs/`, puis choisir un ADR depuis la navigation. Faire défiler jusqu’au diagramme et à ses boutons. | L’index et l’ADR restent consultables. Le titre, le texte et les commandes du diagramme sont visibles et accessibles. |
