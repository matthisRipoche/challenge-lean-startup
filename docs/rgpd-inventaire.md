# Inventaire RGPD des données de l'application

> Document rédigé par l'équipe cyber du groupe. Il couvre l'appli complète, au-delà du MVP (vidéo, capteurs, IA, paiement, localisation). Les règles qui s'appliquent au MVP sont résumées dans le `CLAUDE.md` à la racine.

## Données collectées

L'application traite 12 catégories de données. 4 relèvent toujours des données de santé (morphologie, capteurs, santé physique, santé mentale) et une le devient souvent (données produites par l'IA). Ce sont des données « sensibles » au sens du RGPD. Chaque donnée doit avoir une finalité précise : ce qui ne sert pas à une fonction de l'appli n'est pas collecté (principe de minimisation).

| Catégorie | Exemples de données | Finalité | Statut RGPD | Base légale envisagée |
|---|---|---|---|---|
| Identité et compte | Nom, prénom, e-mail, mot de passe (stocké haché), date de naissance, photo de profil | Créer et sécuriser le compte | Donnée personnelle | Exécution du contrat (CGU) |
| Profil sportif | Sport, club, niveau (ex. R1), poste, main dominante, ancienneté | Adapter les stats et les conseils | Donnée personnelle | Exécution du contrat |
| Morphologie | Taille, poids, âge | Calculer la charge et la fatigue | Santé dès que taille et poids sont croisés | Consentement explicite |
| Performance de match | Attaques, réceptions, services, blocs, pourcentages de réussite, historique | Suivre la progression | Donnée personnelle | Exécution du contrat |
| Vidéos de match | Images du joueur, de ses coéquipiers, des adversaires, de l'arbitre et du public | Analyse par l'IA, transformée en statistiques | Donnée personnelle (image) ; biométrique si l'IA identifie les personnes par leur visage ou leur silhouette | Consentement + information des personnes filmées |
| Données des capteurs | Fréquence cardiaque, accélérations, sauts, distance, sommeil | Mesurer l'effort et la récupération | Santé | Consentement explicite |
| Santé physique | Blessures, douleurs, zones touchées, arrêts, antécédents, ressenti de fatigue | Prévenir les blessures | Santé | Consentement explicite |
| Santé mentale | Humeur, stress, motivation, peur de se reblesser, qualité du sommeil déclarée | Repérer la surcharge et le surentraînement | Santé (très sensible) | Consentement explicite |
| Localisation | Lieu du match ou de l'entraînement, GPS de la montre | Contexte du match | Donnée personnelle (intrusive) | Consentement, désactivable |
| Données techniques | Adresse IP, identifiant de l'appareil, modèle de téléphone, journaux de connexion, rapports de plantage, cookies et traceurs | Sécurité, maintenance, statistiques d'usage | Donnée personnelle | Intérêt légitime (sécurité) ; consentement (mesure d'audience non exemptée) |
| Paiement | Formule choisie, dates de paiement, référence de transaction (la carte reste chez le prestataire : Stripe, App Store, Google Play) | Gérer l'abonnement | Donnée personnelle | Exécution du contrat ; obligation légale (factures) |
| Données produites par l'IA | Score de risque de blessure, alertes de surcharge, points forts et points faibles, recommandations | Conseiller le joueur | Santé quand elles révèlent un état de santé ; profilage | Consentement explicite |

À ajouter si la fonction existe : les échanges avec le support, les avis laissés dans l'appli et les données partagées avec un entraîneur, un kiné ou un médecin du sport (voir plus bas).

## Données de santé : ce qu'elles imposent

Les données de santé sont interdites par principe (article 9 du RGPD) et ne peuvent être traitées que dans des cas précis. Pour notre appli grand public, le seul cas réaliste est le consentement explicite du joueur.

- **Ce qui compte comme donnée de santé** : la CNIL cite dans le sport des exemples comme les blessures notées sur une feuille de match, les bilans psychologiques, ou le poids croisé avec la taille. Une donnée qui permet de déduire un état de santé l'est aussi.
- **Un consentement à part** : il doit être libre, spécifique, éclairé et donné par une action positive. Une case des CGU ne suffit pas : il faut un écran dédié, par finalité (ex. un accord pour la fréquence cardiaque, un autre pour le suivi mental).
- **Refuser sans perdre l'appli** : un joueur qui refuse le volet santé doit pouvoir garder les statistiques de match.
- **Le consentement ne justifie pas tout** : selon la CNIL, il ne suffit pas si la donnée n'a pas de lien direct et nécessaire avec la finalité. Exemple : mesurer la fréquence cardiaque pendant l'entraînement et le match est défendable ; la mesurer en continu le reste de la journée serait excessif.
- **Retrait possible à tout moment** : le joueur doit pouvoir retirer son accord aussi facilement qu'il l'a donné, et ses données de santé doivent alors être supprimées.
- **Hébergement** : si les données de santé sont hébergées chez un prestataire, la CNIL renvoie à l'obligation d'un hébergeur certifié HDS (article L.1111-8 du code de la santé publique). L'ANS précise que l'obligation dépend du contexte (prévention, diagnostic, soins) et s'apprécie au cas par cas : à vérifier pour notre volet prévention des blessures. Dans le doute, choisir un hébergeur certifié HDS, situé dans l'Union européenne.
- **Formalité CNIL** : aucune autorisation préalable n'est nécessaire quand la personne a donné son consentement explicite après avoir été correctement informée.

## Points sensibles propres à notre appli

- **Les personnes filmées qui n'utilisent pas l'appli** : une vidéo de match montre aussi des coéquipiers, des adversaires, l'arbitre et le public. Ces personnes n'ont rien accepté. Pistes : informer le club et les équipes avant le match, n'analyser que le joueur abonné, flouter les autres ou ne garder que les statistiques et supprimer la vidéo après l'analyse.
- **Biométrie** : si l'IA reconnaît un joueur par son visage ou sa silhouette pour l'identifier, la donnée devient biométrique, donc sensible elle aussi. Le simple suivi d'un maillot ou d'un numéro, sans reconnaissance de la personne, reste moins sensible.
- **Les mineurs** : beaucoup de joueurs de club ont moins de 18 ans. En France, un mineur de moins de 15 ans a besoin de l'accord de ses parents pour ce type de service en ligne. Il faut vérifier l'âge à l'inscription et adapter les textes d'information pour qu'un adolescent les comprenne.
- **L'IA et le profilage** : un score de risque de blessure, c'est du profilage. L'appli ne doit pas prendre seule une décision qui affecte fortement le joueur (ex. « tu ne joues pas ce week-end » transmis au coach) : un humain doit pouvoir intervenir et le joueur doit pouvoir contester. Il faut aussi expliquer simplement comment le score est calculé.
- **Le partage avec un coach, un kiné ou un médecin** : c'est le joueur qui décide, personne par personne et donnée par donnée. Le coach voit les stats de jeu ; seul un professionnel de santé choisi par le joueur voit les données médicales. Le club ne doit jamais accéder au volet santé mentale sans accord.
- **La réutilisation des données** : utiliser les vidéos ou les données de santé pour entraîner notre IA est une autre finalité. Elle demande un consentement séparé ou des données réellement anonymisées. Revendre des données de santé est exclu.
- **Le stockage local** : ce qui peut rester sur le téléphone (ex. le journal d'humeur) y reste, sans envoi sur nos serveurs.

## Obligations à documenter

Checklist pour la partie cyber du projet.

- [ ] **Registre des traitements** : une fiche par traitement (compte, stats, vidéo, santé, paiement), avec finalité, données, destinataires, durée de conservation et mesures de sécurité.
- [ ] **Analyse d'impact (AIPD)** : la CNIL indique qu'elle est nécessaire pour la majorité des traitements de données de santé. Notre appli cumule données de santé, mineurs possibles, vidéo et IA : l'AIPD est à prévoir dès la conception.
- [ ] **Politique de confidentialité** : un texte court et clair qui dit qui collecte quoi, pourquoi, pour combien de temps, avec qui c'est partagé et comment exercer ses droits.
- [ ] **Écrans de consentement** : un par usage sensible (santé physique, santé mentale, capteurs, localisation, réutilisation pour l'IA), sans case précochée, avec preuve du consentement conservée.
- [ ] **Droits des utilisateurs** : accès, rectification, effacement, portabilité (export des stats), opposition, retrait du consentement. Réponse sous un mois. Idéalement directement dans les paramètres de l'appli.
- [ ] **Durées de conservation** : à fixer par l'équipe et à justifier. Par exemple : vidéos brutes supprimées après l'analyse, compte inactif supprimé au bout d'une durée définie, factures conservées 10 ans (obligation comptable).
- [ ] **Sous-traitants** : liste des prestataires (hébergeur, service d'IA, envoi d'e-mails, paiement, outils d'analyse), avec un contrat qui encadre leurs obligations (article 28 du RGPD). Vérifier où sont stockées les données et éviter les transferts hors de l'Union européenne.
- [ ] **Sécurité** : chiffrement en transit (TLS) et au repos, mots de passe hachés, double authentification proposée, accès internes limités et tracés, données de santé séparées et pseudonymisées, sauvegardes, tests d'intrusion avant la mise en ligne.
- [ ] **Violation de données** : procédure pour prévenir la CNIL dans les 72 heures, et les utilisateurs si le risque est élevé (ce qui est probable avec des données de santé).
- [ ] **Délégué à la protection des données (DPO)** : obligatoire quand l'activité principale traite des données sensibles à grande échelle. À prévoir si l'appli décolle ; utile dès le départ pour la crédibilité.
- [ ] **Protection dès la conception** : ne développer que les champs vraiment utiles, désactiver par défaut la localisation et le volet santé mentale, laisser le joueur choisir.

## Sources

- [CNIL : collecte de données de santé sur les sportifs](https://cnil.fr/fr/sportifs-quels-cas-et-conditions-collecte-des-donnees-de-sante)
- [CNIL : applications mobiles en santé, les questions à se poser](https://cnil.fr/fr/applications-mobiles-en-sante-et-protection-des-donnees-personnelles-les-questions-se-poser)
- [CNIL : formalités pour les traitements de données de santé](https://cnil.fr/fr/quelles-formalites-pour-les-traitements-de-donnees-de-sante)
- [CNIL : exigences générales en santé (AIPD)](https://cnil.fr/fr/sante-exigences-generales)
- [ANS : champ d'application de l'hébergement de données de santé (HDS)](https://esante.gouv.fr/faq/quel-est-le-champ-dapplication-de-la-legislation-relative-lhebergement-de-donnees-de-sante-caractere-personnel)
