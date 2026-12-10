import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { NEXT_DEPARTURES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { rawDeparture, stubMvg } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[NEXT_DEPARTURES_WIDGET];
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the content is rendered exactly as sent, delays and cancellations included', async (t) => {
  stubMvg(t, {
    departures: [
      rawDeparture(2, { delayInMinutes: 3 }),
      rawDeparture(5, { cancelled: true }),
      rawDeparture(9, { destination: 'A very long destination name that overflows the row' }),
    ],
  });
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.deepEqual(
    status.items.map((i) => i.color),
    ['warning', 'danger', 'success'],
  );
});

test('the live tile references a feature the integration publishes', async (t) => {
  stubMvg(t, { departures: [rawDeparture(2)] });
  const featureIds = new Set(
    (await buildDiscoveredDevices(gladys, config)).flatMap((d) =>
      d.features.map((f) => f.external_id),
    ),
  );
  const tile = (await getContent()).components.find((c) => c.device_feature);
  assert.ok(featureIds.has(tile.device_feature));
});

test('an empty station and an unreachable MVG both give a valid content', async (t) => {
  stubMvg(t, { departures: [] });
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  stubMvg(t, { status: 503 });
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button is handled and answers a short toast', async (t) => {
  stubMvg(t, { departures: [rawDeparture(2)] });
  const button = (await getContent()).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, { actionKey: button.action.key, config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang] && message[lang].length <= 200);
  }
  await assert.rejects(widget.action(gladys, { actionKey: 'unknown', config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
