export type StationLink = {
  label: string;
  url: string;
};

export type StationRecord = {
  federalState: string;
  id: string;
  eva: string;
  links: StationLink[];
  name: string;
  postalCode: string;
  ril: string;
  stationUrl: string;
  street: string;
  town: string;
};
