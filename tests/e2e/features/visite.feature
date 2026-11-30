# language: fr
Fonctionnalité: Découvrir la vallée alpine

  @E2E-01 @CT-VIS-01 @CT-VIS-04 @CT-VIS-07
  Scénario: Explorer depuis le parvis et retrouver la vue d’arrivée
    Étant donné un affichage de recette sans rendu continu
    Et que j’ouvre la visite sur ordinateur
    Quand j’avance depuis le parvis
    Alors le joueur avance vers le sentier
    Quand je clique sur « Retour au parvis »
    Alors je retrouve la vue d’arrivée

  @E2E-04 @CT-VR-01
  Scénario: Visiter la vallée sans navigateur compatible VR
    Étant donné que la VR immersive est indisponible
    Quand j’ouvre la page d’accueil
    Alors la scène est utilisable et le bouton VR est désactivé

  @E2E-04 @CT-VIS-08 @CT-VIS-01
  Scénario: Signaler un échec de chargement puis rouvrir la visite normale
    Étant donné que la vallée ne peut pas être chargée
    Quand j’ouvre la page d’accueil
    Alors la visite indique que la vallée est indisponible
    Quand je rétablis la vallée et rouvre la visite
    Alors la scène est utilisable sur ordinateur

  @E2E-01 @CT-VIS-10
  Scénario: Traverser le pont et revenir sur la rive du parvis
    Étant donné un affichage de recette sans rendu continu
    Et un départ sur le chemin qui mène au pont
    Et que j’ouvre la visite sur ordinateur
    Quand je traverse le pont jusqu’à l’autre rive
    Alors j’atteins la rive opposée
    Quand je retraverse le pont vers le sentier
    Alors je retrouve la rive du parvis

  @E2E-01 @CT-VIS-11
  Plan du scénario: Redescendre et remonter sur <accès>
    Étant donné un affichage de recette sans rendu continu
    Et un départ pour tester « <accès> »
    Et que j’ouvre la visite sur ordinateur
    Quand je quitte le dallage avec des pas de simulation à 60 images par seconde
    Et que je reviens à pied sur le dallage
    Alors je retrouve la surface de départ

    Exemples:
      | accès                      |
      | le parvis côté sentier     |
      | le parvis côté ouest       |
      | le belvédère des portails  |
      | la terrasse du chalet     |
