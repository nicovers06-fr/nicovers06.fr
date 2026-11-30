# ADR 0003 · Spawn et surfaces de locomotion

[Documentation](../README.md) · [Spécification de la visite](../specs/visite-et-locomotion.md)

**Statut** — Accepté.

## Contexte

Le premier placement et le retour au parvis doivent viser le centre de la rose des vents. Les joints entre les pavés laissent des interstices visuels. Des images lentes pendant l’initialisation peuvent provoquer un pas de simulation trop grand pour stabiliser la locomotion.

## Décision

Lire la position depuis `spawn.json`. Construire un disque de collision à partir des dimensions du dallage et sélectionner les autres surfaces d’après les noms de nœuds du GLB. Vérifier par un rayon que le spawn surplombe une collision. Attendre l’enregistrement du sol et la préparation du rendu avant de placer le joueur. Plafonner le pas de simulation IWSDK à 1/60 s.

Réutiliser le groupe de collision pour les rayons de déplacement sur ordinateur et pour la locomotion IWSDK en VR. Appliquer le même placement au démarrage, au clic sur **Retour au parvis** et à l’entrée en VR.

## Initialisation du spawn

```mermaid
flowchart TD
    Spawn["Lire spawn.json"] --> GLB["Charger la vallée GLB"]
    GLB --> World["Créer le monde IWSDK"]
    World --> Sol["Construire et vérifier le sol de collision"]
    Sol --> Prep["Attendre le sol et préparer le rendu"]
    Prep --> Place["Placer le joueur sur la rose des vents"]
    Reset["Retour au parvis"] --> Place
    Session["Entrée en VR"] --> Place
    Sol -.-> Desktop["Rayons de déplacement sur ordinateur"]
    Sol -.-> VR["Locomotion IWSDK en VR"]
```

## Conséquences

Le sol de collision couvre les joints des pavés dès le premier placement et les deux modes partagent la même géométrie de référence. Les noms de nœuds concernés et les coordonnées du spawn font partie du contrat d’export. Après une modification du parvis ou de l’échelle de la scène, vérifier la correspondance entre le dallage, le disque de collision et le spawn.
