# Mise à jour : kit minimal (1 carnet + 1 stylo + 1 vêtement)

## 1. Copier les fichiers
Copiez les fichiers de ce zip dans votre projet **en gardant les mêmes chemins** (remplacer si demandé) :

| Fichier | Nature |
|---|---|
| `src/lib/kit.ts` | NOUVEAU – règle du kit minimal |
| `src/components/kit-rules-modal.tsx` | NOUVEAU – modal d'explication |
| `src/lib/orders.ts` | modifié – la règle est aussi vérifiée côté serveur |
| `src/components/order-form.tsx` | modifié – modal, pastilles de contrôle, bouton désactivé |
| `src/components/pack-playground.tsx` | modifié – simulateur de l'accueil |
| `src/app/page.tsx` | modifié – textes et produits de l'accueil |
| `src/app/commander/page.tsx` | modifié – texte |
| `src/app/admin/parametres/page.tsx` | modifié – texte d'aide |
| `prisma/seed.ts` | modifié – produits séparés |

## 2. Créer les produits « Carnet » et « Stylo »
Aucun `db push` n'est nécessaire (le schéma ne change pas). Lancez simplement :

```bash
npm run db:seed
```
Cela crée **Carnet** et **Stylo** (prix d'exemple : 50 MAD chacun) et **désactive** l'ancien produit combiné « Carnet + Stylo » (les anciennes commandes qui le contiennent restent valides).

Puis, dans **Paramètres → Produits et prix**, fixez les vrais prix de Carnet et Stylo.
Vérifiez que **Carnet** et **Stylo** n'ont *pas* « Couleur + taille » coché, et que Polo, T-shirt, Pull l'ont.

> ⚠️ Les produits sont reconnus par leur **nom** : « Carnet » doit contenir « carnet » et « Stylo » doit contenir « stylo ». Les vêtements sont reconnus par la case « Couleur + taille ».

## 3. Redéployer
`git push` (Vercel redéploie automatiquement).

## Ce qui change pour le jeune
* À l'ouverture de `/commander`, un **modal** explique la composition minimale (1 carnet + 1 stylo + 1 vêtement, plusieurs de chaque possibles).
* Trois pastilles (Carnet / Stylo / Vêtement) se cochent en direct ; un message indique ce qu'il manque.
* Tant que le kit n'est pas complet, le bouton **« Vérifier ma commande » est désactivé** et la condition est rappelée.
* Le serveur refuse aussi toute commande incomplète (même si quelqu'un contourne le formulaire).
