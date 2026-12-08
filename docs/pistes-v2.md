# Budget + : pistes pour une version 2

1. **Synchronisation chiffrée de bout en bout entre appareils** : un relais qui ne voit que des données chiffrées (clé jamais transmise), appairage par QR code, résolution des conflits par opération.
2. **Budget partagé en temps réel** : un espace commun (couple, colocation) chiffré de bout en bout, avec qui-a-payé-quoi et équilibrage des dépenses.
3. **Scan de ticket de caisse avec une IA locale** : reconnaissance du montant, de la date et de l'enseigne dans le navigateur (modèle léger exécuté sur l'appareil, WebGPU ou WASM), sans envoi d'image.
4. **Catégorisation intelligente en local** : un petit modèle entraîné sur l'appareil à partir des corrections de l'utilisateur, en complément des règles.
5. **Rappels par notification** avant les échéances (notifications locales de la PWA).
6. **Prévision de fin de mois** : projection du solde selon le rythme des dépenses, avec plusieurs scénarios.
7. **Budgets variables** : enveloppes qui reportent le reste du mois précédent, budget annuel pour les dépenses irrégulières (cadeaux, rentrée).
8. **Export CSV et PDF** des opérations et d'un bilan mensuel (pour un dossier, un point conseil budget).
9. **Multi-devises** pour les frontaliers et les voyages.
10. **Plus de banques** : formats CAMT.053 et exports spécifiques, avec un jeu de relevés anonymisés partagé par la communauté.
