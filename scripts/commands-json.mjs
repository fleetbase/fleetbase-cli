#!/usr/bin/env node
// Usage: node scripts/commands-json.mjs [dist directory]
// Writes dist/commands.json, the command tree as data (see src/commands-json.ts). Runs after tsc in
// `npm run build`, so the file ships in every package; fleetbase.io reads it at a pinned version.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// defaults read from these at startup would otherwise carry the build machine's values
delete process.env.FLEETBASE_HOME;
delete process.env.FLB_STARTER_TEMPLATE;
delete process.env.FLB_REGISTRY;

// the compiled CLI to describe, where the file is written too (default: dist)
const dist = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist'));
const { createProgram } = await import(pathToFileURL(path.join(dist, 'program.js')).href);
const { commandTree } = await import(pathToFileURL(path.join(dist, 'commands-json.js')).href);

const file = path.join(dist, 'commands.json');
fs.writeFileSync(file, `${JSON.stringify(commandTree(createProgram()), null, 2)}\n`);
console.error(`wrote ${path.relative(process.cwd(), file)}`);
