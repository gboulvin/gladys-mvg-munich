// -----------------------------------------------------------------------------
// Scene actions (SDK v0.14+, Gladys 5.1+), declared in the manifest
// `scene_actions` field and keyed by the same `key`. Fields arrive RESOLVED;
// resolve an object of the declared scalar `outputs`. Throwing fails THIS
// action only. The scene TRIGGERS are fired by src/devices/departures.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { resolveStation, resolveStations } from './devices/index.js';
import { fetchDepartures, filterDepartures, nextDeparture } from './mvg.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Live read of the next departure of a station (the configured one when no
  // station is given), optionally of one line or towards a destination.
  // Nothing found is not a failure: `found` is false, the scene author gates
  // on it.
  async get_next_departure(gladys, { fields, config }) {
    const query = String(fields.station ?? '').trim();
    logger.info(`Scene action get_next_departure <- ${query || 'configured station'}`);
    const station = query ? await resolveStation(query) : (await resolveStations(config))[0];
    const departures = filterDepartures(
      await fetchDepartures(station.globalId, { transportType: config.transport_type }),
      { line: fields.line, destination: fields.destination },
    );
    const next = nextDeparture(departures);
    if (!next) {
      return { found: false, station: station.name };
    }
    return {
      found: true,
      station: station.name,
      line: next.line,
      destination: next.destination,
      minutes: next.minutes,
      delay_minutes: next.delay,
    };
  },
};
