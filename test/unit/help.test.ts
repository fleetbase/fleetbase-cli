import os from 'node:os';
import type { Command } from 'commander';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SCOPES, validateScopes } from '../../src/commands/auth.js';
import { createProgram } from '../../src/program.js';
import { TOKEN, capture, fakeRegistry, flb, reset, useTempHome, writeConfig } from './helpers.js';

function help(...path: string[]): string {
    let command: Command = createProgram();
    for (const name of path) {
        command = command.commands.find((child) => child.name() === name)!;
    }
    return command.helpInformation().replace(/\s+/g, ' ');
}

describe('help text', () => {
    it('flb login --help shows a placeholder, not this machine\'s host name', () => {
        const text = help('login');
        expect(text).toContain('(default: "flb on <hostname>")');
        expect(text).not.toContain(`flb on ${os.hostname()}`);
    });

    it('the config subcommands describe their arguments', () => {
        expect(help('config', 'get')).toMatch(/key\s+registry or organization/);
        expect(help('config', 'unset')).toMatch(/key\s+registry or organization/);
        expect(help('config', 'set')).toMatch(/value\s+the registry URL, or the organization slug/);
    });

    it('instance status and updates say they need the token on this machine', () => {
        expect(help('instance', 'status')).toMatch(/--store-token/);
        expect(help('instance', 'updates')).toMatch(/as for status/);
    });

    it('token create lists the admin scope, which validateScopes accepts', () => {
        expect(help('token', 'create')).toMatch(/review, admin, \*/);
        expect(SCOPES).toContain('admin');
        expect(validateScopes(['admin', 'read'])).toEqual(['admin', 'read']);
    });
});

describe('v1 stubs and login defaults', () => {
    beforeEach(() => {
        useTempHome();
        writeConfig({ tokens: { 'registry.test:8000': TOKEN } });
    });
    afterEach(reset);

    it('generate-token names a command that works, and flb version points at --version', async () => {
        let out = capture();
        expect(await flb('generate-token')).toBe(1);
        expect(out.stderr).toMatch(/Use: flb token create --name <name> --scopes publish --show-token/);

        out = capture();
        expect(await flb('version')).toBe(1);
        expect(out.stderr).toMatch(/flb version was removed in CLI v2/);
        expect(out.stderr).toMatch(/Use: flb --version/);
    });

    it('token create --scopes admin is sent to the registry', async () => {
        const { requests } = fakeRegistry({
            'POST /v1/account/tokens': { token: 'flbp_new', token_details: { id: 'tok_2', name: 'staff', scopes: ['admin'], expires_at: null } },
        });
        capture();
        expect(await flb('token', 'create', '--name', 'staff', '--scopes', 'admin', '--show-token')).toBe(0);
        expect(requests[0].body).toMatchObject({ name: 'staff', scopes: ['admin'] });
    });
});
