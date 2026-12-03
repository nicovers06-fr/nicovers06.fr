# Scène et ressources 3D

[Documentation](../README.md) · [ADR sur les formats](../adrs/0002-source-blender-et-formats.md)

## Repères de la vallée

Le parvis circulaire et sa rose des vents donnent sur le sentier principal. Le chalet, le karaoké et les trois trous de mini-golf se trouvent sur la rive ouest. Une passerelle traverse le ruisseau à l’est. Le sentier rejoint les marches de la terrasse et les trois portails au fond. Le panneau près du parvis présente une vue de dessus du domaine et indique sa propre position avec le repère « Vous êtes ici ». Les deux bancs du parvis sont tangents au bord du cercle et tournés vers son centre. Les trois petits cadres suivent la courbe de la terrasse des portails et s’orientent vers la rose des vents. La grande arche reste en arrière.

Les drapeaux, bancs, poubelles et pancartes sont des objets distincts dans la scène Blender. Les trois cadres de portail sont exportés avec une ouverture libre dans laquelle l’application ajoute les surfaces animées. Le ruisseau est un maillage horizontal avec des UV. La cascade utilise un maillage distinct, incurvé au sommet et légèrement évasé à l’arrivée. Son shader anime des filets descendants et une surface d’écume dédiée couvre la zone d’impact. Des gerbes et des gouttelettes en relief, modélisées et animées dans Blender, sont chargées depuis `assets/cascade-ecume.glb`. La réduction des animations fige ces effets.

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

L’application crée son éclairage et sa caméra au chargement.

## Zones One Piece et Marvel et rivière

Depuis la sortie du pont sur la rive opposée, un sentier mène à la place One Piece, à droite du parvis vu depuis le spawn. La statue de Luffy Gear 5 est centrée sur la place. L’application charge le GLB texturé optimisé pour WebXR indépendamment du décor principal. Le modèle source est conservé dans les ressources publiques. Le sentier et la place participent aux collisions. Sur le plan d’entrée, le repère 7 situe la place et le tracé indique le parcours depuis le pont. Depuis cette place, le sentier se prolonge vers la zone Marvel, au repère 8. La statue en pierre d’Iron Man occupe le centre de la place Marvel et son modèle web est chargé depuis `assets/iron-man.glb`.

La surface de la rivière reste plane. Un shader anime le courant du côté du parvis vers le fond de la vallée. Un masque calculé au chargement à partir des intersections avec le niveau de l’eau localise l’écume autour des rochers, des berges et des culées du pont et dévie localement les filets du courant. La préférence système de réduction des animations fige le courant. L’application prolonge le maillage derrière la cascade et vers la limite rocheuse côté parvis, jusque sous les falaises.

## Portails

| Arche | Destination |
| --- | --- |
| Gauche | [Monopoly City](https://monopoly-xr.nicovers06.fr/) |
| Centre | [Nocturne dans VRChat](https://vrchat.com/home/launch?worldId=wrld_abf7035e-e7f8-45ef-a96b-b5c4cfc91c00) |
| Droite | [Chess XR](https://chess-xr.nicovers06.fr/) |

Les images ondulent et se décalent selon le point de vue à l’intérieur des ouvertures. À portée de sélection, viser un portail affiche sa fiche 3D à gauche. Seuls les champs renseignés dans [portal-info.ts](../../src/portal-info.ts) s’affichent. Les images des fiches utilisent un cadrage paysage. Les dates s’affichent telles qu’elles sont saisies.

En flat et en VR, franchir l’ouverture déclenche un tunnel lumineux de la couleur du portail et ouvre la destination dans le même onglet. Le tunnel masque la vallée jusqu’à la navigation. Avec la préférence système de réduction des animations, il apparaît immédiatement et reste fixe.

## Ambiance sonore

Les sons d’ambiance démarrent après la première interaction avec la visite. La rivière émet une boucle le long de son tracé et le bruit de chute est centré au pied de la cascade. Le volume diminue avec la distance et devient inaudible au-delà de 11 m de la surface de la rivière et de 13 m du point d’impact. Des brises et des chants d’oiseaux ponctuent la visite à intervalles aléatoires dans toute la vallée. En VR, l’écoute des sons d’eau suit la tête du visiteur. Le bouton **Ambiance sonore** se trouve sous la description dans « À propos » en flat et sous les liens sociaux sur la pancarte en VR. Le réglage s’applique aux quatre sons d’ambiance et est mémorisé par le navigateur.

## Karaoké

L’écran près du chalet propose la recherche dans un catalogue de vidéos MP4 locales et leur lecture en flat et en VR. Le bouton du micro demande l’autorisation du navigateur. Une fois activée, la voix reçoit une amplification et une légère réverbération. Le gain augmente en approchant du micro de scène. À 4 m ou au-delà, le retour audio est muet dans les deux modes.

## Après un nouvel export

Vérifier le dossier `public/assets/` et conserver les noms de nœuds attendus par [le code des collisions](../../src/main.ts), notamment `Parvis_circulaire_pavé` après chargement du GLB. Si le parvis se déplace, recalculer le spawn dans le repère glTF. La conversion utilisée est `(x, y, z) Blender → (x, z, -y) glTF`. Vérifier ensuite que les portails restent ouverts, que l’eau est plane et que le panneau conserve sa texture.
