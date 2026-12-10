# MVG (Munich)

Nächste Abfahrten der Münchner Verkehrsgesellschaft: U-Bahn, Tram, Bus

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **MVG (Munich)** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**. Geben Sie unter **Haltestellen** einen oder mehrere Namen ein, getrennt durch `;` (z. B. `Marienplatz; Sendlinger Tor`), und wählen Sie optional ein Verkehrsmittel, einen Zielfilter und die Verspätung, ab der ein Alarm ausgelöst wird. Mit **MVG-Verbindung testen** prüfen Sie alles. Der Dienst ist öffentlich: kein Konto, kein API-Schlüssel. Er deckt nur München (Deutschland) ab und braucht Internetzugang (Cloud).

## Nutzung

Starten Sie einen **Scan**: Jede Haltestelle wird zu einem Gerät mit drei Werten: Minuten bis zur nächsten Abfahrt, deren Verspätung sowie Linie und Ziel. Fügen Sie sie Ihren Dashboards und Szenen hinzu. Die Daten werden standardmäßig jede Minute aktualisiert.

## Szenen und Dashboards

- **Auslöser**: _Abfahrt verspätet_ (Verspätung mindestens der eingestellten Minutenzahl) und _Abfahrt entfällt_, je einmal pro Abfahrt. Filter nach Haltestelle, Verkehrsmittel oder Linie; die Szene erhält Haltestelle, Ziel, Verspätung und Minuten.
- **Aktion**: _Nächste Abfahrt abrufen_ liest live die nächste Abfahrt einer Haltestelle (leer: die erste eingestellte), optional für Linie oder Ziel, und liefert `found`, `station`, `line`, `destination`, `minutes` und `delay_minutes`.
- **Widget**: _Nächste Abfahrten_ listet die nächsten Abfahrten der ersten Haltestelle mit Verspätungen und Ausfällen, plus eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-mvg-munich/issues).
