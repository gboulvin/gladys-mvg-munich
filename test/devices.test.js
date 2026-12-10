import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  ACTIONS,
  buildDiscoveredDevices,
  createPoller,
  resolveStations,
} from '../src/devices/index.js';
import { onPoll } from '../src/devices/departures.js';
import { normalizeConfig } from '../src/config.js';
import { MARIENPLATZ, rawDeparture, stubMvg } from './helpers.js';

const config = normalizeConfig();
const station = { globalId: MARIENPLATZ.globalId, name: MARIENPLATZ.name };

test('Gladys accepts the discovery payload, built on the station globalId', async (t) => {
  stubMvg(t);
  const gladys = createFakeGladys();
  const devices = await buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(devices[0].external_id, gladys.externalIds('station', 'de:09162:2').device);
  assert.equal(devices[0].poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('every feature carries the columns Gladys needs to create it', async (t) => {
  stubMvg(t);
  const [device] = await buildDiscoveredDevices(createFakeGladys(), config);
  for (const feature of device.features) {
    const where = feature.name;
    assert.ok(feature.name, `${where}: name`);
    assert.ok(Number.isFinite(feature.min), `${where}: min`);
    assert.ok(Number.isFinite(feature.max) && feature.min <= feature.max, `${where}: max`);
    assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
    assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
  }
});

test('one device per configured station, an unknown one is skipped', async (t) => {
  stubMvg(t);
  const two = normalizeConfig({ stations: 'Marienplatz; Marienplatz ' });
  assert.equal((await resolveStations(two)).length, 1);
  stubMvg(t, { locations: [] });
  await assert.rejects(resolveStations(config), /No station could be resolved/);
});

test('onPoll publishes the minutes, the delay and the next departure', async (t) => {
  stubMvg(t, { departures: [rawDeparture(4, { delayInMinutes: 1 })] });
  const gladys = createFakeGladys();
  await onPoll(gladys, station, config);
  const ids = gladys.externalIds('station', station.globalId);
  const byFeature = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id, s]),
  );
  assert.ok(byFeature[ids.feature('next-minutes')].state >= 4);
  assert.equal(byFeature[ids.feature('next-delay')].state, 1);
  assert.equal(byFeature[ids.feature('next-departure')].text, 'U3 Moosach');
});

test('a delayed or cancelled departure fires its trigger once, not at every poll', async (t) => {
  stubMvg(t, {
    departures: [
      rawDeparture(2, { delayInMinutes: 7 }),
      rawDeparture(5, { label: 'U6', cancelled: true }),
      rawDeparture(8, { delayInMinutes: 1 }),
    ],
  });
  const gladys = createFakeGladys();
  await onPoll(gladys, station, config);
  await onPoll(gladys, station, config);
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys.sort(), ['departure_cancelled', 'departure_delayed']);
  const delayed = gladys.fake.sceneEvents.find((e) => e.key === 'departure_delayed');
  assert.equal(delayed.data.delay_minutes, 7);
  assert.equal(delayed.data.line, 'U3');
  assert.equal(delayed.data.device, gladys.externalIds('station', station.globalId).device);
});

test('the poller reads at the refresh interval of the config and ignores strangers', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  stubMvg(t, { departures: [rawDeparture(3)] });
  const gladys = createFakeGladys();
  const poll = createPoller();
  const device = { external_id: gladys.externalIds('station', station.globalId).device };
  const slow = normalizeConfig({ poll_frequency: 300 });
  assert.equal(await poll(gladys, device, slow), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, slow), false, 'not due yet');
  t.mock.timers.tick(250_000);
  assert.equal(await poll(gladys, device, slow), true);
  assert.equal(await poll(gladys, { external_id: 'other' }, slow), false);
});

test('a failed read is retried at the next poll', async (t) => {
  stubMvg(t, { departures: [] });
  const gladys = createFakeGladys();
  const poll = createPoller();
  const device = { external_id: gladys.externalIds('station', station.globalId).device };
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).includes('/locations')) {
      return { ok: true, status: 200, json: async () => [MARIENPLATZ] };
    }
    return { ok: false, status: 500, json: async () => [] };
  });
  await assert.rejects(poll(gladys, device, config), /HTTP 500/);
  t.mock.restoreAll();
  stubMvg(t, { departures: [rawDeparture(3)] });
  assert.equal(await poll(gladys, device, config), true);
});

test('the test_connection action answers in the four languages', async (t) => {
  stubMvg(t, { departures: [rawDeparture(3)] });
  const message = await ACTIONS.test_connection(createFakeGladys(), {
    config,
    stations: resolveStations,
  });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /Marienplatz/);
  }
});
