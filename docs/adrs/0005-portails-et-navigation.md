# ADR 0005 · Portails et navigation

[Documentation](../README.md) · [Spécification](../specs/scene-et-ressources.md)

**Statut** — Accepté.

## Contexte

Les arches Blender servent de repères à trois destinations externes. Le rendu, la sélection et le passage doivent coïncider en flat et en VR.

## Décision

Construire au chargement un maillage qui épouse chaque ouverture à partir du cadre exporté. Il porte le shader de parallaxe et d’ondulation et sert à sélectionner la fiche. Pour détecter le passage, tester le segment entre deux positions successives de la caméra en flat ou de la tête en VR contre ces mêmes maillages. Quand le segment rencontre l’ouverture, afficher la transition et naviguer vers l’URL associée dans le même onglet.

```mermaid
flowchart LR
    Frame["Cadre dans le GLB"] --> Shape["Maillage de l’ouverture"]
    Shape --> Render["Shader et fiche au survol"]
    Shape --> Cross["Franchissement"] --> Tunnel["Tunnel lumineux"] --> URL["Navigation externe"]
```

## Conséquences

Les fiches sont alimentées par des données locales. Un changement de nom ou du profil d’une ouverture doit être répercuté dans le code des portails. Le navigateur reprend la navigation au terme de la transition.
