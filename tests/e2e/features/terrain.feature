# language: fr
Fonctionnalité: Circuler dans la vallée sans traverser le décor

  @E2E-01 @CT-VIS-14
  Scénario: Monter l’escalier du belvédère sans accélérer
    Étant donné un affichage de recette sans rendu continu
    Et un départ devant « l’escalier du belvédère »
    Et que j’ouvre la visite sur ordinateur
    Quand je monte les marches en avançant normalement
    Alors je retrouve le dallage sans bond en avant

  @E2E-01 @CT-VIS-15
  Plan du scénario: S’arrêter devant <limite>
    Étant donné un affichage de recette sans rendu continu
    Et un départ devant « <limite> »
    Et que j’ouvre la visite sur ordinateur
    Quand je maintiens la commande pour avancer vers l’obstacle
    Alors je reste de ce côté sans traverser ni tomber

    Exemples:
      | limite                     |
      | la vitre du chalet         |
      | le pied des montagnes      |
