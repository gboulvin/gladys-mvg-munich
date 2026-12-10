import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { rawDeparture, stubMvg } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const declared = manifest.scene_actions.find((a) => a.key === 'get_next_departure');

test('get_next_departure returns the declared outputs for the configured station', async (t) => {
  stubMvg(t, { departures: [rawDeparture(5, { delayInMinutes: 2 }), rawDeparture(9)] });
  const outputs = await SCENE_ACTIONS.get_next_departure(createFakeGladys(), {
    fields: {},
    config,
  });
  assert.equal(outputs.found, true);
  assert.equal(outputs.station, 'Marienplatz');
  assert.equal(outputs.line, 'U3');
  assert.equal(outputs.delay_minutes, 2);
  assert.ok(outputs.minutes >= 7);
  const keys = declared.outputs.map((o) => o.key);
  for (const key of Object.keys(outputs)) {
    assert.ok(keys.includes(key), `output "${key}" is not declared, the core would drop it`);
  }
});

test('get_next_departure honors the line filter and a typed station', async (t) => {
  const requests = stubMvg(t, {
    departures: [rawDeparture(2), rawDeparture(6, { label: 'U6', destination: 'Garching' })],
  });
  const outputs = await SCENE_ACTIONS.get_next_departure(createFakeGladys(), {
    fields: { station: 'Sendlinger Tor', line: 'U6' },
    config,
  });
  assert.equal(outputs.line, 'U6');
  assert.equal(requests[0].searchParams.get('query'), 'Sendlinger Tor');
});

test('get_next_departure reports "nothing found" through its output, not a failure', async (t) => {
  stubMvg(t, { departures: [rawDeparture(2)] });
  const outputs = await SCENE_ACTIONS.get_next_departure(createFakeGladys(), {
    fields: { line: 'U99' },
    config,
  });
  assert.deepEqual(outputs, { found: false, station: 'Marienplatz' });
});
