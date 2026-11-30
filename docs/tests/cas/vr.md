# Cas de tests · Visite immersive

[Index des cas](README.md) · [Exigences](../exigences/README.md)

Pour CT-VR-02 à CT-VR-04, ouvrir la version HTTPS dans Quest Browser ou dans un navigateur avec émulation VR. Préparer les contrôleurs ou leurs équivalents émulés et noter le matériel utilisé dans le résultat.

| Cas | État de départ et étapes | Critère de réussite |
| --- | --- | --- |
| CT-VR-01 | Dans un navigateur sans VR immersive, ouvrir la visite. Une fois la scène chargée, vérifier le bouton VR et avancer avec les commandes de bureau. | **Entrer en VR** est désactivé et les commandes de bureau restent utilisables. |
| CT-VR-02 | Sur l’environnement compatible, ouvrir la visite et attendre l’activation de **Entrer en VR**. Cliquer puis regarder vers le sol. | La session immersive s’ouvre avec l’étoile au sol au point de départ. |
| CT-VR-03 | Dans une session immersive, s’écarter de l’étoile. Quitter la session, puis rouvrir la VR. Vérifier le repère sous le joueur à chaque entrée. | Chaque entrée replace le joueur sur la rose des vents, y compris après une session interrompue volontairement. |
| CT-VR-04 | Au parvis, avancer dans une direction libre, tourner, puis viser une zone de sol proche avec la commande de téléportation. Valider une destination acceptée. | Avancer change la position, tourner change la direction du regard et la téléportation amène le joueur sur la zone de sol choisie. |
| CT-VR-05 | Depuis un navigateur compatible, refuser la demande immersive et revenir à la vue normale. | Un message annonce l’échec, et **Entrer en VR** redevient disponible. |
