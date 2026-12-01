# language: fr
Fonctionnalité: Visiter la vallée en immersion

  @rendered @E2E-02 @CT-VR-02 @CT-VR-03
  Scénario: Entrer en VR et rouvrir une session immersive
    Étant donné un Quest 3 émulé
    Et que j’ouvre la visite sur ordinateur
    Quand j’entre en VR
    Alors une session VR immersive s’ouvre
    Quand je quitte la session VR
    Et que j’entre en VR
    Alors une nouvelle session VR immersive s’ouvre

  @rendered @E2E-02 @CT-VR-05
  Scénario: Revenir à la visite lorsque le navigateur refuse la VR
    Étant donné un Quest 3 émulé
    Et que j’ouvre la visite sur ordinateur
    Quand le navigateur refuse l’ouverture de la VR
    Alors un message s’affiche et je peux réessayer
