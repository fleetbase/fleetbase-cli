import { describe, expect, it, afterEach } from 'vitest';
import { interactive, ask, askSecret, confirm } from '../../src/prompt.js';
import { CliError } from '../../src/util.js';

describe('prompt', () => {
    const originalEnv = { ...process.env };
    const originalStdinTTY = process.stdin.isTTY;
    const originalStderrTTY = process.stderr.isTTY;

    function setTTY(stdin: boolean | undefined, stderr: boolean | undefined) {
        Object.defineProperty(process.stdin, 'isTTY', { value: stdin, configurable: true });
        Object.defineProperty(process.stderr, 'isTTY', { value: stderr, configurable: true });
    }

    afterEach(() => {
        process.env = { ...originalEnv };
        setTTY(originalStdinTTY, originalStderrTTY);
    });

    describe('interactive', () => {
        it('is true only when both stdin and stderr are TTYs and not in CI', () => {
            setTTY(true, true);
            delete process.env.CI;
            expect(interactive()).toBe(true);

            setTTY(true, false);
            expect(interactive()).toBe(false);

            setTTY(false, true);
            expect(interactive()).toBe(false);

            setTTY(true, true);
            process.env.CI = 'true';
            expect(interactive()).toBe(false);

            setTTY(true, true);
            process.env.CI = 'true'; // only exact 'true' is treated as CI
            expect(interactive()).toBe(false);
        });

        it('is false when isTTY is undefined', () => {
            setTTY(undefined, undefined);
            delete process.env.CI;
            expect(interactive()).toBe(false);
        });
    });

    describe('ask / askSecret / confirm without TTY', () => {
        it('ask throws CliError naming the flag when not interactive', async () => {
            setTTY(false, false);
            delete process.env.CI;
            await expect(ask('Name', '--name')).rejects.toThrow(CliError);
            await expect(ask('Name', '--name')).rejects.toThrow(/Missing --name/);
        });

        it('askSecret throws CliError naming the flag when not interactive', async () => {
            setTTY(false, false);
            await expect(askSecret('Password', '--password-stdin')).rejects.toThrow(/Missing --password-stdin/);
        });

        it('confirm throws CliError with the default flag when not interactive', async () => {
            setTTY(false, false);
            await expect(confirm('Proceed?')).rejects.toThrow(/Missing --yes/);
        });

        it('confirm uses the supplied flag', async () => {
            setTTY(false, false);
            await expect(confirm('Proceed?', '--force')).rejects.toThrow(/Missing --force/);
        });

        it('throws when CI is set even if TTYs are present', async () => {
            setTTY(true, true);
            process.env.CI = 'true';
            await expect(ask('Email', '--email')).rejects.toThrow(/Missing --email/);
        });
    });
});
