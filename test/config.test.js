import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, parseStations, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  const config = normalizeConfig();
  for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
    assert.equal(config[key], value, key);
  }
  assert.deepEqual(config.station_list, ['Marienplatz']);
});

test('parseStations splits on ";", trims, dedupes and caps at 5', () => {
  assert.deepEqual(parseStations(' Marienplatz ;Sendlinger Tor;; Marienplatz'), [
    'Marienplatz',
    'Sendlinger Tor',
  ]);
  assert.equal(parseStations('a;b;c;d;e;f;g').length, 5);
  assert.deepEqual(parseStations(undefined), []);
});

test('an empty station list falls back to the default station', () => {
  assert.deepEqual(normalizeConfig({ stations: ' ; ' }).station_list, ['Marienplatz']);
});

test('numbers coming from a form are coerced and kept in range', () => {
  const config = normalizeConfig({ alert_delay: '10', poll_frequency: '5' });
  assert.equal(config.alert_delay, 10);
  assert.equal(config.poll_frequency, 60, 'one minute minimum');
  assert.equal(normalizeConfig({ alert_delay: 'x' }).alert_delay, DEFAULT_CONFIG.alert_delay);
});

test('an unknown transport type falls back to "all"', () => {
  assert.equal(normalizeConfig({ transport_type: 'TRAM' }).transport_type, 'TRAM');
  assert.equal(normalizeConfig({ transport_type: 'plane' }).transport_type, 'all');
});
