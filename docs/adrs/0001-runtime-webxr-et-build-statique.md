# ADR 0001 · Runtime WebXR et build statique

[Documentation](../README.md) · [Spécification du build](../specs/build-et-deploiement.md)

**Statut** — Accepté.

## Contexte

La même scène doit être visitable depuis un navigateur de bureau et depuis un casque compatible WebXR. Le projet doit pouvoir être distribué sous forme de fichiers statiques.

## Décision

Utiliser Meta IWSDK 1.1.0 pour créer le monde, ouvrir la session `immersive-vr` et gérer la locomotion immersive. Le code TypeScript utilise Three via le paquet `super-three` aligné avec IWSDK. Vite déduplique `three`, compile l’application et fournit des chemins relatifs vers ses ressources.

## Du build à la visite

```mermaid
flowchart LR
    Source["Application TypeScript et ressources web"] --> Build["Vite"]
    Build --> Site["Fichiers statiques dans dist/"]
    Site --> Runtime["Monde Meta IWSDK dans le navigateur"]
    Runtime --> Desktop["Visite sur ordinateur"]
    Runtime --> VR["Session WebXR immersive"]
```

## Conséquences

Le site peut être hébergé sur un serveur statique. L’accès immersif dépend de WebXR et d’un contexte sécurisé. Les composants générés par Vite, y compris les modules chargés à la demande, doivent être déployés avec le point d’entrée.
