# language: fr
Fonctionnalité: Traverser les portails

  Plan du scénario: Le portail ouvre sa destination au franchissement
    Étant donné que je me tiens devant le portail <portail>
    Quand je traverse le portail
    Alors je suis redirigé vers <destination>

    Exemples:
      | portail       | destination                                                                                |
      | Monopoly City | https://monopoly-xr.nicovers06.fr/                                                          |
      | Nocturne      | https://vrchat.com/home/launch?worldId=wrld_abf7035e-e7f8-45ef-a96b-b5c4cfc91c00               |
      | Chess XR      | https://chess-xr.nicovers06.fr/                                                             |

  Scénario: Franchir l’ouverture en VR avec un déplacement physique
    Étant donné un Quest 3 émulé
    Et que je me tiens devant le portail Nocturne
    Quand j’entre en VR
    Quand je traverse le portail en avançant dans mon espace VR
    Alors je suis redirigé vers https://vrchat.com/home/launch?worldId=wrld_abf7035e-e7f8-45ef-a96b-b5c4cfc91c00
