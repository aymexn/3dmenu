# Black & White Burger Mons · Pilote en caisse

**Objectif de la V1** — Le client prépare sa sélection sur son téléphone et la présente à l’équipe. Le caissier confirme les choix, saisit les articles et encaisse dans le système actuel. Aucun ticket n’est transmis depuis le téléphone.

## 1 · Démonstration locale disponible

- Carte française, panier enregistré dans le navigateur, quantités, suppression et récapitulatif lisible en caisse. Les choix restent sur le même appareil et la même adresse jusqu’à suppression ou effacement des données.
- Tester West Coast, deux portions de Frites M et une boisson. Recharger la page, ouvrir le panier, corriger une quantité et appuyer sur « Présenter en caisse ». Vérifier que le caissier peut relire les tailles. Vider le panier après passage en caisse.
- Frites M en 3D à /?produit=frites. La boîte mesure environ 104 × 72 mm au sol. Sa taille, les 40 frites modélisées et leur position sont indicatives. Les cinq photos du restaurant ont servi de référence. Les faces imprimées sont issues des photos 1000101599 et 1000101601. Le matériau des frites utilise des détails de la photo 1000101597. Aucun modèle acheté.
- Pour régénérer le modèle, utiliser Blender 4.5 depuis la racine du dépôt avec `blender -b --factory-startup -P scripts/frites.py -- <dossier-des-photos>`. Le générateur écrit le GLB dans apps/web/public/models et la lumière HDR dans apps/web/public/media et Frites-M-v2.blend deux niveaux au-dessus du dossier fourni.

### Composer mon menu

Les 13 burgers Signatures et Smash acceptent une formule ou un burger seul. La formule initialise les frites M et le Pepsi 33 cl. On peut les remplacer, ajouter un dip et des suppléments. Les prix indicatifs de la carte publique https://bnwburger.com/la-carte/ sont codés en centimes dans apps/web/src/app/menu/order.ts. Les tailles sans tarif distinct reprennent le prix de départ. Le panier totalise les produits à l’unité, sans remise de formule. Les choix et montants doivent être validés à Mons. La caisse reçoit uniquement le récapitulatif que le client lui montre sur son téléphone.

## 2 · Validation avec le responsable de Mons

Demander la liste locale des produits disponibles, tarifs TTC, tailles, suppléments, boissons incluses dans chaque box, personnalisations autorisées, ruptures et fiche allergènes à jour. Comparer les noms avec la caisse et mesurer une boîte M. Confirmer l’autorisation d’utiliser les photos et la marque pour la publication.

## 3 · Finalisation de la V1

Filtrer le catalogue par restaurant. Intégrer les prix validés, le total indicatif et les choix obligatoires des menus, sauces et milkshakes. Distinguer les articles personnalisés dans le panier. Ajouter une indication si un panier date d’une visite précédente. Conserver la photo comme solution de repli sur les téléphones moins puissants.

## 4 · Essai sur place

Publier une version HTTPS de test après accord, générer un QR de table et tester sur iPhone et Android en Wi-Fi et réseau mobile. Vérifier la lisibilité à la caisse, la restauration après mise en veille, le mode photo sans 3D et la taille réelle en RA. Faire essayer dix sélections avec l’équipe. Relever le temps de saisie, les questions et les écarts entre écran et ticket. Corriger chaque erreur de taille ou de quantité avant ouverture au public.

## Ensuite

Prioriser les produits les plus consultés pour la 3D, puis les traductions utiles aux clients du restaurant. Étudier une intégration à la caisse uniquement si le test confirme le besoin et si le fournisseur documente les accès. Paiement et envoi en cuisine restent hors du pilote.
