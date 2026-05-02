import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import * as ts from 'typescript';

import { extractStations } from '../data/station-data.js';
import { updateNetex } from '../../update/netex/netex.js';

const DIST_DIR = resolve(process.cwd(), 'dist');
const NETEX_JSON_PATH = resolve(process.cwd(), 'tmp', 'netex', 'netex.json');
const PAGE_SCRIPT_PATH = resolve(process.cwd(), 'src', 'apps', 'frontend', 'page', 'index.ts');
const TEMPLATE_PATH = resolve(
  process.cwd(),
  'src',
  'apps',
  'frontend',
  'page',
  'index.template.html',
);

export const buildFrontend = async (): Promise<void> => {
  await updateNetex();
  await mkdir(DIST_DIR, { recursive: true });

  const [netexSource, pageScript, template] = await Promise.all([
    readFile(NETEX_JSON_PATH, 'utf8'),
    readFile(PAGE_SCRIPT_PATH, 'utf8'),
    readFile(TEMPLATE_PATH, 'utf8'),
  ]);

  const stations = extractStations(JSON.parse(netexSource) as never);
  const appScript = compilePageScript(pageScript);
  const html = template.replace('__APP_SCRIPT__', appScript);

  await Promise.all([
    writeFile(resolve(DIST_DIR, 'stations.json'), JSON.stringify(stations, null, 2)),
    writeFile(resolve(DIST_DIR, 'index.html'), html),
  ]);
};

const compilePageScript = (source: string): string =>
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.None,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;

void buildFrontend();
