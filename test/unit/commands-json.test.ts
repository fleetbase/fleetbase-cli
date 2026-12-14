import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { type CommandEntry, commandTree, placeholders } from '../../src/commands-json.js';
import { createProgram } from '../../src/program.js';
import { VERSION } from '../../src/version.js';
import { reset, useTempHome } from './helpers.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

function find(commands: CommandEntry[], line: string): CommandEntry {
    const all = (list: CommandEntry[]): CommandEntry[] => list.flatMap((entry) => [entry, ...all(entry.commands)]);
    const found = all(commands).find((entry) => entry.command === line);
    if (!found) {
        throw new Error(`no ${line}`);
    }
    return found;
}

describe('commands.json', () => {
    afterEach(reset);

    it('describes every command with its arguments, options and subcommands', () => {
        const tree = commandTree(createProgram());
        expect(tree).toMatchObject({ schema: 1, name: 'flb', version: VERSION });
        expect(tree.options.map((option) => option.long)).toEqual(expect.arrayContaining(['--version', '--registry']));

        const get = find(tree.commands, 'flb config get');
        expect(get.arguments).toEqual([expect.objectContaining({ name: 'key', required: true, variadic: false })]);

        const create = find(tree.commands, 'flb token create');
        expect(create.options.find((option) => option.long === '--name')).toMatchObject({ short: '-n', value: 'required', mandatory: true });
        expect(create.options.find((option) => option.long === '--scopes')).toMatchObject({ default: 'read,publish' });

        const publish = find(tree.commands, 'flb publish');
        expect(publish.options.find((option) => option.long === '--no-wait')).toMatchObject({ negate: true, value: 'none' });
        expect(find(tree.commands, 'flb release').commands.map((command) => command.name)).toEqual(expect.arrayContaining(['status', 'submit', 'yank']));
        expect(find(tree.commands, 'flb listing list').aliases).toEqual(['ls']);
        expect(find(tree.commands, 'flb token revoke').arguments[0]).toMatchObject({ name: 'ids', variadic: true });
    });

    it('marks the v1 stubs as hidden and removed, with their replacement', () => {
        const tree = commandTree(createProgram());
        const stub = find(tree.commands, 'flb bundle');
        expect(stub).toMatchObject({ hidden: true, removed: { replacement: 'flb build' } });
        expect(find(tree.commands, 'flb publish').hidden).toBe(false);
        expect(find(tree.commands, 'flb publish').removed).toBeUndefined();
    });

    it('lists the environment variables and exit codes', () => {
        const tree = commandTree(createProgram());
        expect(tree.environment.map((variable) => variable.name)).toEqual(
            expect.arrayContaining(['FLB_TOKEN', 'FLB_REGISTRY', 'FLB_OIDC_AUDIENCE', 'FLB_STARTER_TEMPLATE', 'FLB_DEBUG', 'FLEETBASE_HOME', 'CI', 'ACTIONS_ID_TOKEN_REQUEST_URL', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN']),
        );
        expect(tree.exitCodes.map((exit) => exit.code)).toEqual([0, 1, 2, 130]);
    });

    it('uses placeholders for values from the building machine', () => {
        const home = useTempHome();
        const text = JSON.stringify(commandTree(createProgram()));
        expect(text).not.toContain(home);
        expect(text).not.toContain(`flb on ${os.hostname()}`);
        expect(text).toContain('~/.fleetbase/config.json');
        expect(placeholders(`flb on ${os.hostname()}`)).toBe('flb on <hostname>');
        expect(placeholders(path.join(os.homedir(), 'x'))).toBe(path.join('~', 'x'));
    });

    it('is written by scripts/commands-json.mjs after a build, and parses', () => {
        // beside dist/, so the compiled files find ../package.json and node_modules as dist/ does
        const out = fs.mkdtempSync(path.join(ROOT, '.test-dist-'));
        try {
            execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', path.join(ROOT, 'tsconfig.build.json'), '--outDir', out], { cwd: ROOT, stdio: 'pipe' });
            execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'commands-json.mjs'), out], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, FLB_STARTER_TEMPLATE: '/somewhere/private/template' } });
            const written = JSON.parse(fs.readFileSync(path.join(out, 'commands.json'), 'utf8'));
            expect(written).toMatchObject({ name: 'flb', version: VERSION });
            expect(written.commands.length).toBeGreaterThan(10);
            expect(JSON.stringify(written)).not.toContain('/somewhere/private/template');
            expect(find(written.commands, 'flb init').options.find((option: { long?: string }) => option.long === '--template')!.default).toBe('https://github.com/fleetbase/starter-extension.git');
        } finally {
            fs.rmSync(out, { recursive: true, force: true });
        }
    }, 180_000);
});
