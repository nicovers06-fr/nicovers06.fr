# language: fr
Fonctionnalité: Découvrir la vallée alpine

  @E2E-01 @CT-VIS-01 @CT-VIS-04 @CT-VIS-07
  Scénario: Explorer depuis le parvis et retrouver la vue d’arrivée
    Étant donné que j’ouvre la visite sur ordinateur
    Quand j’avance depuis le parvis
    Alors le paysage se rapproche à l’écran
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
