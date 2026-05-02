export type NetexJsonValue =
  | string
  | NetexJsonNode
  | NetexJsonValue[]
  | null;

export type NetexJsonNode = {
  _attributes?: Record<string, string>;
  _text?: string;
  [key: string]: NetexJsonValue | undefined;
};

export type UpdateResult = {
  jsonPath: string;
  skipped: boolean;
  updatedOn: string;
  xmlPath: string;
};
