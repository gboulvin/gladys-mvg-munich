// -----------------------------------------------------------------------------
// Client of the public MVG API (Münchner Verkehrsgesellschaft), the one the
// mvg.de departure monitor uses. No account, no API key. Network only happens
// here, so the tests stub `globalThis.fetch`.
// -----------------------------------------------------------------------------

const BASE_URL = 'https://www.mvg.de/api/bgw-pt/v3';
const TIMEOUT_MS = 10_000;

async function getJson(path, params) {
  const url = new URL(`${BASE_URL}/${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`MVG API answered HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Find a station from its name. Resolves `{ globalId, name }`, where
 * `globalId` is the stable id MVG gives the station (e.g. "de:09162:2").
 */
export async function findStation(query) {
  const locations = await getJson('locations', { query });
  const station = Array.isArray(locations)
    ? locations.find((location) => location?.type === 'STATION' && location.globalId)
    : undefined;
  if (!station) {
    throw new Error(`No MVG station found for "${query}"`);
  }
  return { globalId: station.globalId, name: station.name ?? query };
}

// MVG sends milliseconds; tolerate seconds and ISO strings.
function toMs(value) {
  if (typeof value === 'number') {
    return value < 1e11 ? value * 1000 : value;
  }
  return typeof value === 'string' ? Date.parse(value) : NaN;
}

/**
 * Turn a raw MVG departure into the flat shape the integration uses, or
 * `null` when it carries no usable time.
 */
export function normalizeDeparture(raw, now = Date.now()) {
  const plannedAt = toMs(raw?.plannedDepartureTime);
  if (!Number.isFinite(plannedAt)) {
    return null;
  }
  const delay = Math.max(0, Math.round(Number(raw.delayInMinutes) || 0));
  const realtimeAt = toMs(raw.realtimeDepartureTime);
  const departureAt = Number.isFinite(realtimeAt) ? realtimeAt : plannedAt + delay * 60_000;
  const line = String(raw.label ?? '');
  const destination = String(raw.destination ?? '');
  return {
    key: `${line}|${destination}|${plannedAt}`,
    line,
    destination,
    transportType: String(raw.transportType ?? ''),
    plannedAt,
    departureAt,
    minutes: Math.max(0, Math.round((departureAt - now) / 60_000)),
    delay,
    cancelled: raw.cancelled === true,
  };
}

/**
 * Next departures of a station, soonest first.
 * @param {string} globalId station id from findStation
 * @param {{ transportType?: string, limit?: number }} options
 */
export async function fetchDepartures(globalId, { transportType = 'all', limit = 20 } = {}) {
  const params = { globalId, limit, offsetInMinutes: 0 };
  if (transportType !== 'all') {
    params.transportTypes = transportType;
  }
  const raw = await getJson('departures', params);
  const now = Date.now();
  return (Array.isArray(raw) ? raw : [])
    .map((departure) => normalizeDeparture(departure, now))
    .filter(Boolean)
    .sort((a, b) => a.departureAt - b.departureAt);
}

/**
 * Keep the departures of a line and/or going to a destination (text contained
 * in it, case-insensitive). An empty criterion keeps everything.
 */
export function filterDepartures(departures, { line = '', destination = '' } = {}) {
  const wantedLine = String(line).trim().toLowerCase();
  const wantedDestination = String(destination).trim().toLowerCase();
  return departures.filter(
    (departure) =>
      (!wantedLine || departure.line.toLowerCase() === wantedLine) &&
      (!wantedDestination || departure.destination.toLowerCase().includes(wantedDestination)),
  );
}

/** First departure that is not cancelled. */
export function nextDeparture(departures) {
  return departures.find((departure) => !departure.cancelled);
}
