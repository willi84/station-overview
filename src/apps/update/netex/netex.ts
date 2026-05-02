import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parse } from 'node-html-parser';

import type { NetexJsonNode, NetexJsonValue, UpdateResult } from './netex.d.js';

const NETEX_URL = 'https://bahnhof.de/daten/netex';
const TMP_DIR = resolve(process.cwd(), 'tmp', 'netex');
const XML_PATH = resolve(TMP_DIR, 'netex.xml');
const JSON_PATH = resolve(TMP_DIR, 'netex.json');
const META_PATH = resolve(TMP_DIR, 'last-update.json');
type XmlNode = {
  attributes?: Record<string, string>;
  childNodes: XmlNode[];
  nodeType: number;
  rawTagName?: string;
  rawText?: string;
};

export const updateNetex = async (): Promise<UpdateResult> => {
  await mkdir(TMP_DIR, { recursive: true });

  if (await isFreshToday()) {
    return createResult(true);
  }

  await downloadXml();
  const xml = await readFile(XML_PATH, 'utf8');
  const json = xmlToJson(xml);

  await writeFile(JSON_PATH, JSON.stringify(json, null, 2));
  await writeFile(META_PATH, JSON.stringify({ updatedOn: getToday() }, null, 2));

  return createResult(false);
};

const isFreshToday = async (): Promise<boolean> => {
  const [xmlExists, jsonExists, updatedOn] = await Promise.all([
    fileExists(XML_PATH),
    fileExists(JSON_PATH),
    readUpdatedOn(),
  ]);

  return xmlExists && jsonExists && updatedOn === getToday();
};

const downloadXml = async (): Promise<void> => {
  await mkdir(dirname(XML_PATH), { recursive: true });
  const response = await fetch(NETEX_URL, {
    headers: {
      'accept-encoding': 'gzip, deflate, br',
    },
  });

  if (!response.ok) {
    throw new Error(`NETEX download failed with status ${response.status}`);
  }

  const body = Buffer.from(await response.arrayBuffer());
  await writeFile(XML_PATH, body);
};

const readUpdatedOn = async (): Promise<string | null> => {
  if (!(await fileExists(META_PATH))) {
    return null;
  }

  const meta = JSON.parse(await readFile(META_PATH, 'utf8')) as {
    updatedOn?: unknown;
  };

  return typeof meta.updatedOn === 'string' ? meta.updatedOn : null;
};

const fileExists = async (filePath: string): Promise<boolean> => {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
};

const getToday = (): string => new Date().toISOString().slice(0, 10);

const createResult = async (skipped: boolean): Promise<UpdateResult> => ({
  skipped,
  updatedOn: (await readUpdatedOn()) ?? getToday(),
  xmlPath: XML_PATH,
  jsonPath: JSON_PATH,
});

const xmlToJson = (xml: string): NetexJsonNode => {
  const root = parse(xml, { comment: false });
  return nodeToJson(root as XmlNode) as NetexJsonNode;
};

const nodeToJson = (node: XmlNode): NetexJsonValue => {
  const result: NetexJsonNode = {};

  if (node.attributes && Object.keys(node.attributes).length > 0) {
    result._attributes = node.attributes;
  }

  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      const text = child.rawText?.trim();

      if (text) {
        result._text = result._text ? `${result._text} ${text}` : text;
      }
      continue;
    }

    if (!child.rawTagName) {
      continue;
    }

    const childValue = nodeToJson(child);
    const currentValue = result[child.rawTagName];

    if (currentValue === undefined) {
      result[child.rawTagName] = childValue;
      continue;
    }

    result[child.rawTagName] = Array.isArray(currentValue)
      ? [...currentValue, childValue]
      : [currentValue, childValue];
  }

  return hasContent(result) ? result : null;
};

const hasContent = (value: NetexJsonNode): boolean => Object.keys(value).length > 0;
