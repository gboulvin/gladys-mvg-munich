// -----------------------------------------------------------------------------
// Device catalog: one device per configured MVG station.
//
// Stations are resolved from their name through the MVG API (network), then
// cached: the device external_id is built from the station `globalId`.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { findStation } from '../mvg.js';
import * as departures from './departures.js';

const logger = createLogger({ name: 'devices' });

export const SCENE_TRIGGER_KEYS = departures.sceneTriggers;

// Manifest actions, keyed by the action `key`.
export const ACTIONS = departures.actions;

// Station name typed by the user -> { globalId, name }. A failure is not cached.
const stationCache = new Map();

export function clearStationCache() {
  stationCache.clear();
}

/**
 * Resolve one station from its name (cached).
 * @param {string} query name typed by the user
 */
export async function resolveStation(query) {
  const cacheKey = query.toLowerCase();
  if (!stationCache.has(cacheKey)) {
    stationCache.set(cacheKey, await findStation(query));
  }
  return stationCache.get(cacheKey);
}

/**
 * Resolve every configured station. One that cannot be found is logged and
 * skipped; none found at all throws, so the user sees why nothing shows up.
 */
export async function resolveStations(config) {
  const results = await Promise.allSettled(config.station_list.map(resolveStation));
  const stations = [];
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      stations.push(result.value);
    } else {
      logger.warn(`Station "${config.station_list[index]}": ${result.reason.message}`);
    }
  });
  if (stations.length === 0) {
    throw new Error(`No station could be resolved (${results[0].reason.message})`);
  }
  return stations;
}

/** Discovery payload for Gladys (one device per station). */
export async function buildDiscoveredDevices(gladys, config) {
  const stations = await resolveStations(config);
  return stations.map((station) => departures.buildDevice(gladys, station));
}

/** The configured station a device belongs to, from its external_id. */
export async function findStationByDevice(gladys, device, config) {
  const stations = await resolveStations(config);
  return stations.find(
    (station) => departures.deviceExternalId(gladys, station) === device.external_id,
  );
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: read the device's station at the refresh
 * interval the user chose (`poll_frequency`, seconds). Resolves `true` when
 * read, `false` when skipped. A read that throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const station = await findStationByDevice(gladys, device, config);
    if (!station) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await departures.onPoll(gladys, station, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
