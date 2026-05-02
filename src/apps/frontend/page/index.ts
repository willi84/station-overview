type StationLink = {
  label: string;
  url: string;
};

type StationRecord = {
  federalState: string;
  id: string;
  eva: string;
  links: StationLink[];
  name: string;
  postalCode: string;
  ril: string;
  street: string;
  town: string;
};

type FederalStateMeta = {
  emblemUrl: string;
  label: string;
};

const createWikimediaFileUrl = (fileName: string): string =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}`;

const createFederalStateMeta = (label: string, fileName: string): FederalStateMeta => ({
  emblemUrl: createWikimediaFileUrl(fileName),
  label,
});

const searchInput = document.querySelector<HTMLInputElement>('#search-input');
const federalStateFilter = document.querySelector<HTMLElement>('#federal-state-filter');
const tableBody = document.querySelector<HTMLTableSectionElement>('#station-table-body');
const resultCount = document.querySelector<HTMLElement>('#result-count');
let activeFederalState = '';

const FEDERAL_STATE_META: Record<string, FederalStateMeta> = {
  'Baden-Wuerttemberg': createFederalStateMeta('Baden-Wuerttemberg', 'Greater coat of arms of Baden-Württemberg.svg'),
  Bayern: createFederalStateMeta('Bayern', 'Bayern_Wappen.svg'),
  Berlin: createFederalStateMeta('Berlin', 'DEU_Berlin_COA.svg'),
  Brandenburg: createFederalStateMeta('Brandenburg', 'DEU_Brandenburg_COA.svg'),
  Bremen: createFederalStateMeta('Bremen', 'Bremen_Wappen(Klein).svg'),
  Hamburg: createFederalStateMeta('Hamburg', 'DEU_Hamburg_COA.svg'),
  Hessen: createFederalStateMeta('Hessen', 'Coat of arms of Hesse.svg'),
  'Mecklenburg-Vorpommern': createFederalStateMeta(
    'Mecklenburg-Vorpommern',
    'Coat of arms of Mecklenburg-Western Pomerania (small).svg',
  ),
  Niedersachsen: createFederalStateMeta('Niedersachsen', 'Coat of arms of Lower Saxony.svg'),
  'Nordrhein-Westfalen': createFederalStateMeta(
    'Nordrhein-Westfalen',
    'Coat of arms of North Rhine-Westphalia.svg',
  ),
  'Rheinland-Pfalz': createFederalStateMeta('Rheinland-Pfalz', 'Coat of arms of Rhineland-Palatinate.svg'),
  Saarland: createFederalStateMeta('Saarland', 'Wappen_des_Saarlands.svg'),
  Sachsen: createFederalStateMeta('Sachsen', 'Coat of arms of Saxony.svg'),
  'Sachsen-Anhalt': createFederalStateMeta('Sachsen-Anhalt', 'Wappen Sachsen-Anhalt.svg'),
  'Schleswig-Holstein': createFederalStateMeta('Schleswig-Holstein', 'Coat of arms of Schleswig-Holstein.svg'),
  Thueringen: createFederalStateMeta('Thueringen', 'Coat of arms of Thuringia.svg'),
};

const start = async (): Promise<void> => {
  if (!searchInput || !federalStateFilter || !tableBody || !resultCount) {
    return;
  }

  const stations = await loadStations();
  renderFederalStateOptions(stations);
  renderStations(stations);
  searchInput.addEventListener('input', () => renderStations(filterStations(stations)));
  federalStateFilter.addEventListener('click', (event) => handleFederalStateFilterClick(event, stations));
};

const loadStations = async (): Promise<StationRecord[]> => {
  const response = await fetch('./stations.json');
  return (await response.json()) as StationRecord[];
};

const filterStations = (stations: StationRecord[]): StationRecord[] => {
  const normalizedQuery = searchInput?.value.trim().toLocaleLowerCase('de') ?? '';

  return stations.filter((station) => {
    const matchesQuery = !normalizedQuery || createSearchValue(station).includes(normalizedQuery);
    const matchesFederalState = !activeFederalState || station.federalState === activeFederalState;

    return matchesQuery && matchesFederalState;
  });
};

const createSearchValue = (station: StationRecord): string =>
  [station.name, station.id, station.eva, station.ril, station.town, station.federalState]
    .join(' ')
    .toLocaleLowerCase('de');

const renderFederalStateOptions = (stations: StationRecord[]): void => {
  if (!federalStateFilter) {
    return;
  }

  const options = Array.from(new Set(stations.map((station) => station.federalState).filter(Boolean))).sort((left, right) =>
    left.localeCompare(right, 'de'),
  );

  federalStateFilter.innerHTML = [
    createFederalStateFilterButton('', 'Alle', createWikimediaFileUrl('Flag of Germany.svg')),
    ...options.map(
      (federalState) =>
        createFederalStateFilterButton(
          federalState,
          getFederalStateMeta(federalState).label,
          getFederalStateMeta(federalState).emblemUrl,
        ),
    ),
  ].join('');
};

const renderStations = (stations: StationRecord[]): void => {
  if (!tableBody || !resultCount) {
    return;
  }

  resultCount.textContent = String(stations.length);
  tableBody.innerHTML = stations.map(createRow).join('');
};

const createRow = (station: StationRecord): string => `
  <tr>
    <td>
      <div class="d-flex align-items-center gap-2">
        <img
          src="https://upload.wikimedia.org/wikipedia/commons/6/65/OOjs_UI_icon_mapPin-ltr-progressive.svg"
          alt=""
          width="16"
          height="16"
          loading="lazy"
        />
        <span>${escapeHtml(station.name)}</span>
      </div>
    </td>
    <td><code>${escapeHtml(station.id)}</code></td>
    <td>${escapeHtml(station.eva)}</td>
    <td>${escapeHtml(station.ril)}</td>
    <td>${escapeHtml(station.town)}</td>
    <td>
      <div class="d-flex align-items-center gap-2">
        <img
          class="state-emblem"
          src="${escapeHtml(getFederalStateMeta(station.federalState).emblemUrl)}"
          alt="Wappen ${escapeHtml(getFederalStateMeta(station.federalState).label)}"
          loading="lazy"
        />
        <span>${escapeHtml(getFederalStateMeta(station.federalState).label)}</span>
      </div>
    </td>
    <td>${escapeHtml(formatAddress(station))}</td>
    <td>${renderLinks(station.links)}</td>
  </tr>
`;

const formatAddress = (station: StationRecord): string =>
  [station.street, [station.postalCode, station.town].filter(Boolean).join(' ')].filter(Boolean).join(', ');

const renderLinks = (links: StationLink[]): string =>
  links
    .map(
      (link) =>
        `<a class="d-block small" href="${escapeHtml(link.url)}" target="_blank" rel="noreferrer">${escapeHtml(link.label)}</a>`,
    )
    .join('');

const handleFederalStateFilterClick = (event: Event, stations: StationRecord[]): void => {
  const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-federal-state]');

  if (!button) {
    return;
  }

  activeFederalState = button.dataset.federalState ?? '';
  updateFederalStateFilterState();
  renderStations(filterStations(stations));
};

const updateFederalStateFilterState = (): void => {
  if (!federalStateFilter) {
    return;
  }

  for (const button of federalStateFilter.querySelectorAll<HTMLButtonElement>('[data-federal-state]')) {
    const isActive = (button.dataset.federalState ?? '') === activeFederalState;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  }
};

const createFederalStateFilterButton = (federalState: string, label: string, emblemUrl: string): string => `
  <button
    type="button"
    class="state-filter-button${!federalState ? ' active' : ''}"
    data-federal-state="${escapeHtml(federalState)}"
    aria-pressed="${String(!federalState)}"
    title="${escapeHtml(label)}"
  >
    <img class="state-emblem" src="${escapeHtml(emblemUrl)}" alt="" loading="lazy" />
    <span>${escapeHtml(label)}</span>
  </button>
`;

const getFederalStateMeta = (federalState: string): FederalStateMeta =>
  FEDERAL_STATE_META[federalState] ?? createFederalStateMeta(federalState, 'https://upload.wikimedia.org/wikipedia/commons/6/65/OOjs_UI_icon_mapPin-ltr-progressive.svg');

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

void start();
