// Shared by the tests: a stubbed MVG API (the tests never touch the network).

import { clearStationCache } from '../src/devices/index.js';

export const MARIENPLATZ = { type: 'STATION', globalId: 'de:09162:2', name: 'Marienplatz' };

/** A raw MVG departure, `minutes` from now. */
export function rawDeparture(minutes, extra = {}) {
  return {
    plannedDepartureTime: Date.now() + minutes * 60_000,
    realtime: true,
    delayInMinutes: 0,
    transportType: 'UBAHN',
    label: 'U3',
    destination: 'Moosach',
    cancelled: false,
    ...extra,
  };
}

/**
 * Stub `fetch` for the test: `locations` answers the stations, `departures`
 * the raw departures. Returns the list of requested URLs.
 */
export function stubMvg(t, { locations = [MARIENPLATZ], departures = [], status = 200 } = {}) {
  clearStationCache();
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const target = new URL(url);
    requests.push(target);
    const body = target.pathname.endsWith('/locations') ? locations : departures;
    return { ok: status === 200, status, json: async () => body };
  });
  return requests;
}
