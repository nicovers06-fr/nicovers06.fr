# language: fr
Fonctionnalité: Consulter la documentation statique de la vallée

  @E2E-03 @CT-DOC-01 @CT-DOC-02 @CT-DOC-03 @CT-DOC-04 @CT-DOC-05 @CT-DOC-06
  Scénario: Consulter le diagramme des collisions et revenir à la vallée
    Étant donné que j’ouvre l’index de la documentation
    Quand je suis le lien de la spécification de la visite vers l’ADR sur le spawn
    Alors le diagramme d’initialisation est visible
    Quand j’utilise les boutons et la molette du diagramme
    Alors le pourcentage de zoom suit les commandes
    Quand je déplace le diagramme à la souris puis au clavier
    Alors je peux le recentrer à 100 %
    Quand j’ouvre directement l’ADR dans une fenêtre étroite
    Alors le diagramme d’initialisation est visible
    Quand je retourne à l’index puis à la visite
    Alors la scène est utilisable sur ordinateur
