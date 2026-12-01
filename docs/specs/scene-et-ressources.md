# Scène et ressources 3D

[Documentation](../README.md) · [ADR sur les formats](../adrs/0002-source-blender-et-formats.md)

## Repères de la vallée

Le parvis circulaire et sa rose des vents donnent sur le sentier principal. Le chalet, le karaoké et les trois trous de mini-golf se trouvent sur la rive ouest. Une passerelle traverse le ruisseau à l’est. Le sentier rejoint les marches de la terrasse et les trois portails au fond. Le panneau près du parvis présente une vue de dessus du domaine et indique sa propre position avec le repère « Vous êtes ici ». Les deux bancs du parvis sont tangents au bord du cercle et tournés vers son centre. Les trois petits cadres suivent la courbe de la terrasse des portails et s’orientent vers la rose des vents. La grande arche reste en arrière.

Les drapeaux, bancs, poubelles et pancartes sont des objets distincts dans la scène Blender. Les trois cadres de portail ont une ouverture libre pour l’ajout ultérieur de surfaces à shader. Le ruisseau est un maillage horizontal avec des UV. La cascade dispose de sa propre surface.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [Portfolio XR.blend](../../exports/Portfolio%20XR.blend) | Source éditable avec collections, matériaux procéduraux et texture intégrée du plan |
| [Portfolio XR.fbx](../../exports/Portfolio%20XR.fbx) | Export d’échange avec maillages, caméras, éclairages et texture du plan |
| [vallee.glb](../../public/assets/vallee.glb) | Scène web compressée Meshopt avec couleurs de base et texture du plan |
| [spawn.json](../../public/assets/spawn.json) | Position initiale du joueur sous forme d’un tableau `position` de trois nombres finis en mètres |

En VR, à chaque départ, viser **Prendre le putter** et
appuyer sur la gâchette de la manette qui tiendra le club. Frapper la balle
avec la tête du putter. La pancarte compte les coups, permet de replacer la
balle au départ et affiche le nombre de coups quand le trou est réussi.

En mode flat, sélectionner **Jouer** sur une pancarte, puis s’approcher de la
balle. Orienter le regard dans la direction du tir. Maintenir le bouton gauche
de la souris ou un doigt immobile pour charger la jauge. Relâcher pour tirer.
Sur mobile, un glissement active le joystick correspondant. En quittant la
zone du mini-golf, la partie et les scores sont réinitialisés et la jauge de
puissance disparaît.

L’application crée son éclairage et sa caméra au chargement. Les animations d’eau, les shaders de portail et leurs interactions sont à réaliser ultérieurement. La scène de karaoké et le mini-golf possèdent leurs propres interactions.

## Après un nouvel export

Vérifier le dossier `public/assets/` et conserver les noms de nœuds attendus par [le code des collisions](../../src/main.ts), notamment `Parvis_circulaire_pavé` après chargement du GLB. Si le parvis se déplace, recalculer le spawn dans le repère glTF. La conversion utilisée est `(x, y, z) Blender → (x, z, -y) glTF`. Vérifier ensuite que les portails restent ouverts, que l’eau est plane et que le panneau conserve sa texture.
