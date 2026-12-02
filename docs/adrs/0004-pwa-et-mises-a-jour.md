# ADR 0004 · PWA et cycle de mise à jour

[Documentation](../README.md) · [Spécification](../specs/build-et-deploiement.md)

**Statut** — Accepté.

## Contexte

La visite doit rester accessible hors ligne après une première installation. Les nouveaux fichiers statiques peuvent devenir visibles à des moments différents pendant un déploiement.

## Décision

Générer le service worker au build à partir des fichiers statiques et calculer un identifiant à partir de leur contenu. Précacher les ressources et vérifier la concordance de la version HTML avant l’activation automatique. Servir le document d’accueil mis en cache avec le worker actif. Si la page affichée utilise une autre version, proposer un rechargement explicite.

```mermaid
flowchart LR
    Build["Build versionné"] --> Cache["Précache et vérification du HTML"] --> Active["Activation du worker"] --> Reload["Rafraîchir avec le document associé"]
```

## Conséquences

La visite et la documentation locale sont disponibles une fois le précache terminé. Les MP4 du karaoké sont stockés à la sélection et lisibles hors ligne après téléchargement complet. Les destinations externes dépendent de la connectivité et de leur propre hébergement.
