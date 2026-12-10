# MVG (Munich)

Next public transport departures in Munich (MVG): subway, tram, bus

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **MVG (Munich)** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab. Type your station name(s) in **Stations**, separated by `;` (e.g. `Marienplatz; Sendlinger Tor`), and optionally choose a transport type, a destination filter and the delay from which an alert fires. Click **Test the MVG connection** to check it. The service is public: no account and no API key. It only covers Munich (Germany) and needs Internet access (cloud).

## Usage

Run a **scan**: each station becomes a device with three features: minutes to the next departure, its delay, and the next line and destination. Add them to your dashboards and scenes. The data is refreshed every minute by default.

## Scenes and dashboards

- **Triggers**: _Departure delayed_ (delay at least the configured number of minutes) and _Departure cancelled_, each fired once per departure. Filter by station, transport type or line; the scene gets the station, destination, delay and minutes.
- **Action**: _Get the next departure_ reads live the next departure of a station (the first configured one if empty), optionally for a line or destination, and returns `found`, `station`, `line`, `destination`, `minutes` and `delay_minutes`.
- **Widget**: _Next departures_ lists the next departures of the first station with delays and cancellations, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-mvg-munich/issues).
