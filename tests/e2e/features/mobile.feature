# language: fr
Fonctionnalité: Se déplacer et regarder au toucher dans la vallée

  @mobile @CT-VIS-12
  Scénario: Se déplacer avec un geste qui commence dans la moitié droite
    Étant donné un affichage de recette sans rendu continu
    Et que j’ouvre la visite sur mobile
    Quand je touche la scène sans glisser
    Alors le joystick reste invisible
    Quand je fais glisser mon doigt au-delà du cercle du joystick
    Alors le joystick est centré sur mon point de départ et son bouton reste dans le cercle
    Et le joueur se déplace dans la direction du geste
    Quand je relâche le joystick
    Alors le joystick disparaît et le joueur s’arrête

  @mobile @CT-VIS-13
  Scénario: Orienter la caméra avec un geste qui commence dans la moitié gauche
    Étant donné un affichage de recette sans rendu continu
    Et que j’ouvre la visite sur mobile
    Quand je glisse depuis la gauche puis franchis le milieu de l’écran
    Alors seul le joystick gauche apparaît et oriente le regard vers la droite et le haut
    Quand je glisse dans le sens opposé sans relâcher
    Alors la caméra tourne vers la gauche et baisse le regard
    Quand je relâche le joystick
    Alors les deux joysticks disparaissent et les commandes s’arrêtent

  @mobile @CT-VIS-13
  Scénario: Avancer et tourner la caméra avec deux doigts
    Étant donné un affichage de recette sans rendu continu
    Et que j’ouvre la visite sur mobile
    Quand j’active les deux joysticks avec deux doigts
    Alors je peux avancer et orienter le regard en même temps
    Quand je relâche le joystick
    Alors les deux joysticks disparaissent et les commandes s’arrêtent
