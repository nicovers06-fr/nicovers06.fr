# ADR 0002 · Source Blender et formats de diffusion

[Documentation](../README.md) · [Spécification de la scène](../specs/scene-et-ressources.md)

**Statut** — Accepté.

## Contexte

Le projet doit conserver une scène éditable, fournir un export FBX et charger le décor dans un navigateur avec un poids de téléchargement maîtrisé.

## Décision

Conserver le fichier Blender et le FBX dans `exports/`. Livrer la scène au navigateur sous forme de GLB compressé Meshopt dans `public/assets/`. Le runtime initialise `GLTFLoader` avec `MeshoptDecoder`. L’export web garde la texture du panneau et reprend les couleurs de base des matériaux procéduraux.

## Parcours des fichiers

```mermaid
flowchart LR
    Source["Portfolio XR.blend"] --> FBX["Portfolio XR.fbx"]
    Source --> Export["Export GLB et compression Meshopt"]
    Export --> Public["public/assets/vallee.glb"]
    Public --> Dist["dist/assets/vallee.glb"]
    Dist --> Loader["GLTFLoader et MeshoptDecoder"]
    Loader --> Scene["Scène IWSDK"]
```

## Conséquences

Le GLB optimisé s’appuie sur le maillage exporté et un éclairage créé par l’application. Pour modifier le décor ou affiner ses matériaux, partir du fichier Blender. Une modification de la source exige un nouvel export des formats concernés. Le build npm copie le GLB existant.
