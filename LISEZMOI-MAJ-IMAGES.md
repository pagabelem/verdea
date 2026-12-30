# Mise à jour : vraies photos produits + gourde optionnelle

## 1. Copier les fichiers (en gardant les chemins)

| Fichier | Nature |
|---|---|
| `public/produits/*.jpg` (35 images) | NOUVEAU – vraies photos : T-shirt / Polo / Pull × Noir, Rouge, Blanc, Beige (face + dos), carnet « Le jardin confié », stylo, gourde, packs complets |
| `src/lib/visuals.ts` | NOUVEAU – associe produit / couleur → photo |
| `src/components/color-showcase.tsx` | NOUVEAU – galerie interactive modèle × couleur × face/dos |
| `src/components/brand.tsx` | modifié – les photos « Kit » pointent vers les vraies images |
| `src/components/order-form.tsx` | modifié – aperçu du vêtement, couleurs en pastilles, carte « Option : la gourde » |
| `src/components/kit-rules-modal.tsx` | modifié – sac + gourde dans le modal |
| `src/components/pack-playground.tsx` | modifié – vraies photos dans le simulateur |
| `src/components/catalog-data.ts` | modifié – couleur (hex) transmise au formulaire |
| `src/app/page.tsx` | modifié – accueil : galerie couleurs, pack complet + gourde, galerie réelle |
| `prisma/seed.ts` | modifié – vraies couleurs + produit Gourde |

Le schéma de base **ne change pas** : pas de `db push`.

## 2. Ajouter la gourde et les couleurs
```bash
npm run db:seed
```
* crée le produit **Gourde à 30 MAD** (sans couleur ni taille, facultatif) ;
* crée les couleurs **Noir, Rouge, Blanc, Beige** et **désactive** Vert et Bleu (les anciennes commandes restent valides).

## 3. Modifier le prix de la gourde (ou d'un produit)
**Paramètres → Produits et prix** : le prix est stocké en base de données, modifiable à tout moment. Les commandes déjà passées gardent leur ancien prix.
Vous pouvez aussi désactiver la gourde (liste déroulante « Actif / Désactivé ») : l'option disparaît du formulaire et du site.

> Les photos sont associées par le **nom** du produit (« Polo », « T-shirt », « Pull », « Carnet », « Stylo », « Gourde ») et de la couleur (Noir, Rouge, Blanc, Beige). Ne les renommez pas autrement, sinon la photo ne s'affichera pas (le site continue de fonctionner).

## 4. Redéployer
`git push` (Vercel redéploie).

Optionnel : le dossier `public/kits/` (anciennes images) n'est plus utilisé, vous pouvez le supprimer.
