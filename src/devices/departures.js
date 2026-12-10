// -----------------------------------------------------------------------------
// Device type: STATION (next departures of one MVG station).
//
// One device per configured station. The platform id is the stable `globalId`
// MVG gives the station, never its label. Read by polling; it also fires the
// `departure_delayed` and `departure_cancelled` scene triggers.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchDepartures, filterDepartures, nextDeparture } from '../mvg.js';

export const DEVICE_TYPE = 'station';

const logger = createLogger({ name: DEVICE_TYPE });

// Feature keys, kept in one place so discovery and polling always agree.
export const FEATURE = { MINUTES: 'next-minutes', DELAY: 'next-delay', NEXT: 'next-departure' };

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const DEPARTURE_DELAYED_TRIGGER = 'departure_delayed';
export const DEPARTURE_CANCELLED_TRIGGER = 'departure_cancelled';

// Departures watched for events, and events sent per poll (the core admits
// 300 events/minute per integration).
const WATCHED_DEPARTURES = 10;

// Departures already announced, per device: one event per departure, not one
// per poll. Pruned to the departures still listed.
const announced = new Map();

export function deviceExternalId(gladys, station) {
  return gladys.externalIds(DEVICE_TYPE, station.globalId).device;
}

export function buildDevice(gladys, station) {
  const ids = gladys.externalIds(DEVICE_TYPE, station.globalId);
  const minutes = {
    category: DEVICE_FEATURE_CATEGORIES.DURATION,
    type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
    unit: DEVICE_FEATURE_UNITS.MINUTES,
    min: 0,
    max: 1440,
    read_only: true,
    has_feedback: false,
  };
  return {
    name: `MVG ${station.name}`,
    external_id: ids.device,
    // Polled once a minute; the user's own interval is applied by the poller.
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        ...minutes,
        name: 'Minutes to the next departure',
        external_id: ids.feature(FEATURE.MINUTES),
        keep_history: true,
      },
      {
        ...minutes,
        name: 'Delay of the next departure',
        external_id: ids.feature(FEATURE.DELAY),
        keep_history: true,
      },
      {
        name: 'Next departure',
        external_id: ids.feature(FEATURE.NEXT),
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        min: 0,
        max: 0,
        read_only: true,
        has_feedback: false,
        keep_history: false,
      },
    ],
  };
}

/** Departures of a station once the user's transport and destination filters apply. */
export async function readDepartures(station, config) {
  const departures = await fetchDepartures(station.globalId, {
    transportType: config.transport_type,
  });
  return filterDepartures(departures, { destination: config.destination });
}

function eventData(gladys, station, departure) {
  return {
    device: deviceExternalId(gladys, station),
    station: station.name,
    transport_type: departure.transportType,
    line: departure.line,
    destination: departure.destination,
    delay_minutes: departure.delay,
    minutes: departure.minutes,
  };
}

async function fireEvents(gladys, station, departures, config) {
  const deviceId = deviceExternalId(gladys, station);
  const seen = announced.get(deviceId) ?? new Set();
  const watched = departures.slice(0, WATCHED_DEPARTURES);
  for (const departure of watched) {
    const trigger = departure.cancelled
      ? DEPARTURE_CANCELLED_TRIGGER
      : departure.delay >= config.alert_delay
        ? DEPARTURE_DELAYED_TRIGGER
        : null;
    // The delay of a departure keeps growing: announce it once, at the first
    // poll that sees it over the threshold.
    if (trigger && !seen.has(`${trigger}|${departure.key}`)) {
      seen.add(`${trigger}|${departure.key}`);
      await gladys.publishSceneEvent(trigger, eventData(gladys, station, departure));
    }
  }
  const listed = new Set(watched.map((departure) => departure.key));
  announced.set(
    deviceId,
    new Set([...seen].filter((entry) => listed.has(entry.slice(entry.indexOf('|') + 1)))),
  );
}

/** Read the station and publish the states and the scene events. */
export async function onPoll(gladys, station, config) {
  const ids = gladys.externalIds(DEVICE_TYPE, station.globalId);
  const departures = await readDepartures(station, config);
  const next = nextDeparture(departures);
  logger.info(`Read ${departures.length} departures of ${station.name}`);
  if (next) {
    await gladys.publishStates([
      { device_feature_external_id: ids.feature(FEATURE.MINUTES), state: next.minutes },
      { device_feature_external_id: ids.feature(FEATURE.DELAY), state: next.delay },
    ]);
    await gladys.publishState(ids.feature(FEATURE.NEXT), {
      text: `${next.line} ${next.destination}`.trim().slice(0, 100),
    });
  }
  await fireEvents(gladys, station, departures, config);
}

// Manifest actions owned by this device type.
export const actions = {
  async test_connection(gladys, { config, stations }) {
    const [station] = await stations(config);
    const next = nextDeparture(await readDepartures(station, config));
    if (!next) {
      return {
        en: `MVG reachable, but no departure listed for ${station.name} right now.`,
        fr: `MVG joignable, mais aucun départ listé pour ${station.name} actuellement.`,
        de: `MVG erreichbar, aber derzeit keine Abfahrt für ${station.name}.`,
        es: `MVG accesible, pero no hay salidas para ${station.name} ahora.`,
      };
    }
    const where = `${next.line} → ${next.destination}`;
    return {
      en: `MVG OK: ${station.name}, next ${where} in ${next.minutes} min.`,
      fr: `MVG OK : ${station.name}, prochain ${where} dans ${next.minutes} min.`,
      de: `MVG OK: ${station.name}, nächste ${where} in ${next.minutes} Min.`,
      es: `MVG OK: ${station.name}, próxima ${where} en ${next.minutes} min.`,
    };
  },
};

export const sceneTriggers = [DEPARTURE_DELAYED_TRIGGER, DEPARTURE_CANCELLED_TRIGGER];
