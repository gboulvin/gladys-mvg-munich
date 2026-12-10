import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchDepartures,
  filterDepartures,
  findStation,
  nextDeparture,
  normalizeDeparture,
} from '../src/mvg.js';
import { MARIENPLATZ, rawDeparture, stubMvg } from './helpers.js';

test('findStation returns the first station with its stable globalId', async (t) => {
  const requests = stubMvg(t, {
    locations: [{ type: 'ADDRESS', name: 'x' }, MARIENPLATZ],
  });
  assert.deepEqual(await findStation('Marienplatz'), {
    globalId: 'de:09162:2',
    name: 'Marienplatz',
  });
  assert.equal(requests[0].searchParams.get('query'), 'Marienplatz');
});

test('findStation fails when nothing matches', async (t) => {
  stubMvg(t, { locations: [] });
  await assert.rejects(findStation('Nowhere'), /No MVG station found/);
});

test('an HTTP error is reported', async (t) => {
  stubMvg(t, { status: 503 });
  await assert.rejects(findStation('Marienplatz'), /HTTP 503/);
});

test('normalizeDeparture computes minutes, delay and a stable key', () => {
  const now = 1_700_000_000_000;
  const departure = normalizeDeparture(
    {
      plannedDepartureTime: now + 4 * 60_000,
      delayInMinutes: 2,
      label: 'U3',
      destination: 'Moosach',
      transportType: 'UBAHN',
    },
    now,
  );
  assert.equal(departure.minutes, 6, 'the delay moves the departure');
  assert.equal(departure.delay, 2);
  assert.equal(departure.key, `U3|Moosach|${now + 4 * 60_000}`);
  assert.equal(normalizeDeparture({ plannedDepartureTime: 'nope' }), null);
});

test('fetchDepartures sorts, drops unusable rows and filters the transport type', async (t) => {
  const requests = stubMvg(t, {
    departures: [rawDeparture(9, { label: 'U6' }), { label: 'junk' }, rawDeparture(3)],
  });
  const departures = await fetchDepartures('de:09162:2', { transportType: 'UBAHN' });
  assert.deepEqual(
    departures.map((d) => d.line),
    ['U3', 'U6'],
  );
  assert.equal(requests[0].searchParams.get('globalId'), 'de:09162:2');
  assert.equal(requests[0].searchParams.get('transportTypes'), 'UBAHN');
  await fetchDepartures('de:09162:2');
  assert.equal(requests[1].searchParams.has('transportTypes'), false);
});

test('filterDepartures and nextDeparture', () => {
  const list = [
    normalizeDeparture(rawDeparture(1, { cancelled: true })),
    normalizeDeparture(rawDeparture(2, { label: 'U6', destination: 'Garching' })),
    normalizeDeparture(rawDeparture(3)),
  ];
  assert.equal(nextDeparture(list).line, 'U6', 'a cancelled departure is not the next one');
  assert.equal(filterDepartures(list, { line: 'u3' }).length, 2);
  assert.equal(filterDepartures(list, { destination: 'garch' }).length, 1);
  assert.equal(filterDepartures(list).length, 3);
});
