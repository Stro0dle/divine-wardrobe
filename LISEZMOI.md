# Divine Wardrobe

Un mod [Bondage Club](https://www.bondage-europe.com/) pour sauver, prévisualiser et partager des tenues. Stockage compact, aperçu au survol et Outfit Studio. C'est un addon séparé : il peut tourner à côté de BC Outfit Manager.

[English version](README.md)

## Installation

**Tampermonkey (recommandé, mises à jour automatiques) :** installe [Tampermonkey](https://www.tampermonkey.net/), ouvre [divine-wardrobe.user.js](https://github.com/Stro0dle/divine-wardrobe/raw/main/divine-wardrobe.user.js) et clique **Installer**.

**Favori :** crée un favori avec cette URL et clique-le à chaque fois que Bondage Club est ouvert :

```
javascript:(()=>{const s=document.createElement('script');s.crossOrigin='anonymous';s.src='https://stro0dle.github.io/divine-wardrobe/bundle.js?'+Date.now();document.head.appendChild(s);})();
```

N'utilise qu'une des deux méthodes.

## L'ouvrir

- Clique un personnage, puis l'icône de robe en bas à gauche du dialogue.
- Ou tape `/dwardrobe` dans le chat. Ajoute un nom ou un numéro pour habiller quelqu'un d'autre : `/dwardrobe Alice`, `/dwardrobe 12345`.

## Fonctions

- **Tenues** : sauver ce qui est porté (entraves, cadenas, crafts, couleurs, calques), le porter, renommer, réordonner, chercher, copier son code.
- **Aperçu** : survoler une tenue la montre sur le personnage avant de la porter.
- **Choisir les objets** : pour chaque tenue, choisir emplacement par emplacement ce qui va sur la personne habillée (vêtements, cosplay, cheveux, corps, entraves, collier, piercings, cadenas) et ce qu'elle garde. Les entraves qu'elle porte et que la tenue n'a pas restent, sauf si tu les coches pour les retirer. « Tout de la tenue » et « Tout garder » règlent tout d'un coup. Aussi accessible depuis la question « L'enfiler ? ».
- **Crafts** : les objets craftés gardent leur type, leurs effets et leurs calques sauvés au lieu de revenir aux réglages du craft.
- **Cadenas** : remplacer les cadenas de la tenue (combinaison, mot de passe, minuterie) en la portant ou en copiant son code.
- **Dossiers** : ranger les tenues et en déplacer plusieurs d'un coup.
- **Outfit Studio** : créer une tenue sur un mannequin, avec propriétés d'objets, cadenas, couleurs, calques et apparence.
- **Codes** : importer et exporter des codes compatibles BCX et BC Outfit Manager. L'import prend aussi le JSON d'une tenue, collé ou depuis un fichier .json.
- **Sauvegarde** : tout sauver dans un fichier et le restaurer, en fusion ou en remplacement. Tout supprimer demande trois confirmations et propose d'abord une sauvegarde.
- **Langues** : anglais et français. Réglages › Langue.

Jusqu'à 1000 tenues, gardées dans le stockage local du navigateur.

## Depuis BC Outfit Manager

Au premier lancement, Divine Wardrobe copie tes tenues de BC Outfit Manager, sans modifier ses données. Sauvegarde › Importer à nouveau les recopie plus tard, sans rien supprimer. Les fichiers de sauvegarde de BC Outfit Manager se restaurent aussi.

## Avec les extensions de vêtements (Echo, SCE)

Les objets et coiffures d'[echo-clothing-ext](https://github.com/SugarChain-Studio/echo-clothing-ext) s'enregistrent et se portent comme les autres. Ses coiffures comptent comme des cheveux et le Studio liste ses objets. Dans « Choisir les objets », ses slots en plus (🍔Cloth 2, 🍔Wings 2...) sont dans leur catégorie, juste après le slot qu'ils copient.

Pareil pour [SCE](https://github.com/Proudkiller0015/sce) : ses vêtements et ses slots en plus (« Haut 2 »...) s'enregistrent et se portent comme les autres. Dans les deux cas, charge l'extension avant d'ouvrir une tenue qui en contient, sinon ces objets sont ignorés (« Choisir les objets » les montre en grisé).

## Développement

```
npm install
npm run check      # typecheck, tests, build, smoke test
```

`npm run build` écrit `dist/bundle.js` et un userscript autonome, `dist/divine-wardrobe.user.js`.

Chaque push sur `main` publie le bundle sur GitHub Pages.

## Crédits

- Interface reprise de [Divine Padlock](https://github.com/Stro0dle/divine-padlock).

## Licence

GPL-3.0 ou ultérieure. Voir [LICENSE](LICENSE).

Icônes : [Font Awesome Free](https://fontawesome.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
