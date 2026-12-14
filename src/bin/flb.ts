#!/usr/bin/env node
import { nodeTooOld } from '../node-version.js';

// before the CLI itself loads: on an older Node it would fail later with an unrelated error
const tooOld = nodeTooOld(process.versions.node);
if (tooOld) {
    process.stderr.write(`${tooOld}\n`);
    process.exit(1);
}

const { main } = await import('../program.js');
process.exitCode = await main(process.argv);
