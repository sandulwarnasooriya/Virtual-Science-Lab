// Copies shared-data/experiments_master.json into src/data/ so the bundler
// always builds against the single source of truth produced by the pipeline.
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, '..', '..', 'shared-data', 'experiments_master.json');
const dest = join(root, '..', 'src', 'data', 'experiments_master.json');
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
const m = JSON.parse(readFileSync(dest, 'utf8'));
console.log(`[sync-data] ${m.metadata.total_experiments} experiments -> src/data/experiments_master.json`);
