# language: fr
Fonctionnalité: Se déplacer au toucher dans la vallée

  @mobile @CT-VIS-12
  Scénario: Faire apparaître et déplacer le joystick au doigt
    Étant donné un affichage de recette sans rendu continu
    Et que j’ouvre la visite sur mobile
    Quand je touche la scène sans glisser
    Alors le joystick reste invisible
    Quand je fais glisser mon doigt au-delà du cercle du joystick
    Alors le joystick est centré sur mon point de départ et son bouton reste dans le cercle
    Et le joueur se déplace dans la direction du geste
    Quand je relâche le joystick
    Alors le joystick disparaît et le joueur s’arrête
