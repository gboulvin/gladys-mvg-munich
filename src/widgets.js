// -----------------------------------------------------------------------------
// Dashboard widgets (SDK v0.14+, Gladys 5.1+): declarative contents the core
// renders with its own theme. Each entry is keyed by the manifest widget `key`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { resolveStations } from './devices/index.js';
import { FEATURE, DEVICE_TYPE, readDepartures } from './devices/departures.js';

const logger = createLogger({ name: 'widgets' });

export const NEXT_DEPARTURES_WIDGET = 'next_departures';
const ACTIONS = { REFRESH: 'refresh' };
const ROWS = 6;

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

function departureRow(departure) {
  const label = truncate(`${departure.line} → ${departure.destination}`, 40);
  if (departure.cancelled) {
    return {
      label,
      icon: 'x-circle',
      value: { en: 'Cancelled', fr: 'Supprimé', de: 'Entfällt', es: 'Cancelado' },
      color: WIDGET_COLORS.DANGER,
    };
  }
  const delayed = departure.delay > 0;
  return {
    label,
    icon: 'clock',
    value: delayed ? `${departure.minutes} min (+${departure.delay})` : `${departure.minutes} min`,
    color: delayed ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
  };
}

export const WIDGETS = {
  [NEXT_DEPARTURES_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${NEXT_DEPARTURES_WIDGET}`);
      let station;
      let departures;
      try {
        [station] = await resolveStations(config);
        departures = await readDepartures(station, config);
      } catch (err) {
        logger.warn(`Widget content unavailable: ${err.message}`);
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'MVG is unreachable right now.',
                fr: 'MVG est injoignable pour le moment.',
                de: 'MVG ist derzeit nicht erreichbar.',
                es: 'MVG no está disponible ahora mismo.',
              },
            },
          ],
        };
      }
      const rows = departures.slice(0, ROWS);
      return {
        ttl_seconds: 60,
        components: [
          { type: 'text', text: truncate(station.name, 40), variant: 'heading' },
          rows.length > 0
            ? { type: 'status', items: rows.map(departureRow) }
            : {
                type: 'text',
                text: {
                  en: 'No departure listed.',
                  fr: 'Aucun départ listé.',
                  de: 'Keine Abfahrt gelistet.',
                  es: 'Ninguna salida listada.',
                },
              },
          {
            type: 'value',
            label: { en: 'Next in', fr: 'Prochain dans', de: 'Nächste in', es: 'Próxima en' },
            icon: 'clock',
            device_feature: gladys
              .externalIds(DEVICE_TYPE, station.globalId)
              .feature(FEATURE.MINUTES),
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    // After a successful action the core drops the cached content and every
    // open dashboard refetches it.
    async action(gladys, { actionKey }) {
      logger.info(`onWidgetAction <- ${NEXT_DEPARTURES_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        return {
          en: 'Departures refreshed.',
          fr: 'Départs actualisés.',
          de: 'Abfahrten aktualisiert.',
          es: 'Salidas actualizadas.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
