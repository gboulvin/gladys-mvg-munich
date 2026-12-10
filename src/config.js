// -----------------------------------------------------------------------------
// Integration configuration.
//
// Filled in by the user from the `config_schema` of the manifest. The SDK
// fetches it (`gladys.getConfig()`) and notifies every change through
// `gladys.onConfigUpdated()`. This module only provides defaults and
// normalizes the received object, so the rest of the code never meets
// `undefined`.
// -----------------------------------------------------------------------------

export const TRANSPORT_FILTERS = ['all', 'UBAHN', 'SBAHN', 'TRAM', 'BUS'];

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Station names separated by ";" (one Gladys device per station).
  stations: 'Marienplatz',
  transport_type: 'all',
  // Keep only the departures whose destination contains this text ('' = all).
  destination: '',
  // Delay (minutes) from which the `departure_delayed` trigger fires.
  alert_delay: 5,
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

const MAX_STATIONS = 5;

/**
 * Split the `stations` text into distinct, non-empty station names.
 * @param {unknown} value text typed by the user
 */
export function parseStations(value) {
  const names = String(value ?? '')
    .split(';')
    .map((name) => name.trim())
    .filter(Boolean);
  return [...new Set(names)].slice(0, MAX_STATIONS);
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const number = (key, min, max) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : DEFAULT_CONFIG[key];
  };
  const stations = parseStations(raw.stations ?? DEFAULT_CONFIG.stations);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    stations: stations.length > 0 ? stations.join('; ') : DEFAULT_CONFIG.stations,
    station_list: stations.length > 0 ? stations : parseStations(DEFAULT_CONFIG.stations),
    transport_type: TRANSPORT_FILTERS.includes(raw.transport_type)
      ? raw.transport_type
      : DEFAULT_CONFIG.transport_type,
    destination: String(raw.destination ?? '').trim(),
    alert_delay: number('alert_delay', 1, 60),
    poll_frequency: number('poll_frequency', 60, 3600),
  };
}
