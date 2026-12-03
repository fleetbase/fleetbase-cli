import { beforeEach, describe, expect, it, vi } from 'vitest';

const wizard = vi.fn(async () => {});

vi.mock('@fleetbase/installer', () => ({ installFleetbaseCommand: wizard }));

const { createProgram, main } = await import('../../src/program.js');

describe('flb install-fleetbase', () => {
    beforeEach(() => {
        wizard.mockClear();
        process.exitCode = undefined;
    });

    it('is a listed command with the installer flags', () => {
        const command = createProgram().commands.find((item) => item.name() === 'install-fleetbase');

        expect(command).toBeDefined();
        expect(createProgram().helpInformation()).toContain('install-fleetbase');
        expect(command!.options.map((option) => option.long)).toEqual(['--host', '--environment', '--directory', '--app-name', '--non-interactive']);
    });

    it('runs the installer wizard with the flags it was given', async () => {
        const code = await main(['node', 'flb', 'install-fleetbase', '--directory', './fleetbase', '--environment', 'production', '--host', 'fleet.example.com', '--app-name', 'Acme', '--non-interactive']);

        expect(code).toBe(0);
        expect(wizard).toHaveBeenCalledTimes(1);
        expect(wizard).toHaveBeenCalledWith({ directory: './fleetbase', environment: 'production', host: 'fleet.example.com', appName: 'Acme', nonInteractive: true });
    });

    it('runs the wizard with no flags, for the interactive install', async () => {
        const code = await main(['node', 'flb', 'install-fleetbase']);

        expect(code).toBe(0);
        expect(wizard).toHaveBeenCalledWith({});
    });
});

describe('the real @fleetbase/installer', () => {
    it('exports the wizard the command calls', async () => {
        const installer = await vi.importActual<Record<string, unknown>>('@fleetbase/installer');
        const exported = installer.installFleetbaseCommand ?? (installer.default as Record<string, unknown> | undefined)?.installFleetbaseCommand;

        expect(typeof exported).toBe('function');
    });
});
