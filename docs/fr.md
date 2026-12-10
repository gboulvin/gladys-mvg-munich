# MVG (Munich)

Prochains départs des transports de Munich (MVG) : métro, tram, bus

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le catalogue des intégrations externes.
2. Cherchez **MVG (Munich)** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration**. Saisissez le ou les noms de station dans **Stations**, séparés par `;` (ex. `Marienplatz; Sendlinger Tor`), puis choisissez si besoin un type de transport, un filtre de destination et le retard à partir duquel une alerte se déclenche. Cliquez sur **Tester la connexion à MVG** pour vérifier. Le service est public : ni compte ni clé d'API. Il ne couvre que Munich (Allemagne) et demande un accès Internet (cloud).

## Utilisation

Lancez un **scan** : chaque station devient un appareil avec trois valeurs : minutes avant le prochain départ, son retard, et la ligne et la destination suivantes. Ajoutez-les à vos tableaux de bord et scènes. Les données sont rafraîchies chaque minute par défaut.

## Scènes et tableaux de bord

- **Déclencheurs** : _Départ retardé_ (retard d'au moins le nombre de minutes configuré) et _Départ supprimé_, chacun émis une fois par départ. Filtrez par station, type de transport ou ligne ; la scène reçoit la station, la destination, le retard et les minutes.
- **Action** : _Obtenir le prochain départ_ lit en direct le prochain départ d'une station (la première configurée si vide), éventuellement pour une ligne ou une destination, et renvoie `found`, `station`, `line`, `destination`, `minutes` et `delay_minutes`.
- **Widget** : _Prochains départs_ liste les prochains départs de la première station avec retards et suppressions, et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-mvg-munich/issues).
