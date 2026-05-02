import type { StationLink, StationRecord } from './station-data.d.js';

type JsonNode = {
  _attributes?: Record<string, string>;
  _text?: string;
  [key: string]: JsonNode | JsonNode[] | string | undefined;
};

type JsonValue = JsonNode | JsonNode[] | string | undefined;

export const extractStations = (data: JsonNode): StationRecord[] => {
  const stopPlaces = getPathNode(
    data,
    'PublicationDelivery',
    'dataObjects',
    'CompositeFrame',
    'frames',
    'SiteFrame',
    'stopPlaces',
  );
  const stops = toArray(stopPlaces?.StopPlace);

  return stops.map(mapStation).sort((left, right) => left.name.localeCompare(right.name, 'de'));
};

const mapStation = (stop: JsonNode): StationRecord => {
  const keyList = getPathNode(stop, 'keyList');
  const postalAddress = getPathNode(stop, 'PostalAddress');
  const keys = mapKeyValues(keyList?.KeyValue);
  const stationUrl = getText(stop.Url);
  const normalizedUrl = keys.NORMALIZED_ID_URI ?? '';
  const id = stop._attributes?.id ?? '';

  return {
    federalState: getFederalState(id),
    id,
    eva: keys.EVA ?? '',
    links: createLinks(stationUrl, normalizedUrl),
    name: getText(stop.Name),
    postalCode: getText(postalAddress?.PostCode),
    ril: keys.RIL ?? '',
    stationUrl,
    street: getText(postalAddress?.Street),
    town: getText(postalAddress?.Town),
  };
};

const FEDERAL_STATE_BY_CODE: Record<string, string> = {
  '01': 'Schleswig-Holstein',
  '02': 'Hamburg',
  '03': 'Niedersachsen',
  '04': 'Bremen',
  '05': 'Nordrhein-Westfalen',
  '06': 'Hessen',
  '07': 'Rheinland-Pfalz',
  '08': 'Baden-Wuerttemberg',
  '09': 'Bayern',
  '10': 'Saarland',
  '11': 'Berlin',
  '12': 'Brandenburg',
  '13': 'Mecklenburg-Vorpommern',
  '14': 'Sachsen',
  '15': 'Sachsen-Anhalt',
  '16': 'Thueringen',
};

const createLinks = (stationUrl: string, normalizedUrl: string): StationLink[] =>
  [
    stationUrl ? { label: 'bahnhof.de', url: stationUrl } : null,
    normalizedUrl ? { label: 'normalized id', url: normalizedUrl } : null,
  ].filter(Boolean) as StationLink[];

const getFederalState = (id: string): string => {
  const municipalityCode = id.match(/de:(\d{5})/u)?.[1];

  if (!municipalityCode) {
    return '';
  }

  return FEDERAL_STATE_BY_CODE[municipalityCode.slice(0, 2)] ?? '';
};

const mapKeyValues = (value: JsonValue): Record<string, string> =>
  toArray(value).reduce<Record<string, string>>((result, entry) => {
    const key = getText(entry.Key);
    const itemValue = getText(entry.Value);

    if (key && itemValue) {
      result[key] = itemValue;
    }

    return result;
  }, {});

const getText = (value: JsonValue): string => {
  if (typeof value === 'string') {
    return value;
  }

  if (Array.isArray(value)) {
    return getText(value[0]);
  }

  return value?._text ?? '';
};

const getNode = (value: JsonValue): JsonNode | undefined => {
  if (!value) {
    return undefined;
  }

  if (Array.isArray(value)) {
    return value.find((entry): entry is JsonNode => typeof entry !== 'string');
  }

  return typeof value === 'string' ? undefined : value;
};

const getPathNode = (node: JsonNode, ...keys: string[]): JsonNode | undefined =>
  keys.reduce<JsonNode | undefined>((current, key) => getNode(current?.[key]), node);

const toArray = (value: JsonValue): JsonNode[] => {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.filter((entry): entry is JsonNode => typeof entry !== 'string');
  }

  return typeof value === 'string' ? [] : [value];
};
