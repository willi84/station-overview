import { createServer } from 'node:http';
import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

import { buildFrontend } from '../build/build.js';

const DIST_DIR = resolve(process.cwd(), 'dist');
const PORT = 4173;
const WATCH_DIRS = [
  resolve(process.cwd(), 'src', 'apps', 'frontend', 'page'),
  resolve(process.cwd(), 'src', 'apps', 'frontend', 'data'),
  resolve(process.cwd(), 'tmp', 'netex'),
];

const start = async (): Promise<void> => {
  await rebuild();
  createStaticServer().listen(PORT, () => {
    console.log(`frontend dev server: http://localhost:${PORT}`);
  });
  watchFiles();
};

const rebuild = async (): Promise<void> => {
  await buildFrontend();
  console.log(`frontend rebuilt: ${new Date().toISOString()}`);
};

const createStaticServer = () =>
  createServer(async (request, response) => {
    const requestPath = request.url === '/stations.json' ? 'stations.json' : 'index.html';
    const filePath = join(DIST_DIR, requestPath);

    try {
      const body = await readFile(filePath);
      response.setHeader('Content-Type', getContentType(extname(filePath)));
      response.end(body);
    } catch {
      response.statusCode = 404;
      response.end('Not found');
    }
  });

const watchFiles = (): void => {
  let timeout: NodeJS.Timeout | null = null;

  for (const directory of WATCH_DIRS) {
    watch(directory, () => {
      if (timeout) {
        clearTimeout(timeout);
      }

      timeout = setTimeout(() => {
        void rebuild();
      }, 150);
    });
  }
};

const getContentType = (extension: string): string => {
  if (extension === '.json') {
    return 'application/json; charset=utf-8';
  }

  return 'text/html; charset=utf-8';
};

void start();
