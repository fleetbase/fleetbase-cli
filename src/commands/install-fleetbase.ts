import type { Command } from 'commander';

/** What `@fleetbase/installer` reads from its options. */
export interface InstallFleetbaseOptions {
    host?: string;
    environment?: string;
    directory?: string;
    appName?: string;
    nonInteractive?: boolean;
}

type Wizard = (options: InstallFleetbaseOptions) => Promise<void>;

/**
 * The wizard lives in `@fleetbase/installer` (also `npx @fleetbase/installer`). It is loaded
 * only when the command runs: nothing else in the CLI needs it.
 */
async function loadWizard(): Promise<Wizard> {
    const module = (await import('@fleetbase/installer')) as { installFleetbaseCommand?: Wizard; default?: { installFleetbaseCommand?: Wizard } };
    const wizard = module.installFleetbaseCommand ?? module.default?.installFleetbaseCommand;
    if (typeof wizard !== 'function') {
        throw new Error('@fleetbase/installer did not load. Reinstall the CLI, or run `npx @fleetbase/installer`.');
    }
    return wizard;
}

/**
 * `flb install-fleetbase`: installs Fleetbase itself with Docker. The same flags as
 * `npx @fleetbase/installer`, which this runs.
 */
export function register(program: Command): void {
    program
        .command('install-fleetbase')
        .description('Install Fleetbase with Docker through the setup wizard (same as `npx @fleetbase/installer`)')
        .option('--host <host>', 'Host or IP address to bind to (default: localhost)')
        .option('--environment <environment>', 'Environment: development or production (default: development)')
        .option('--directory <directory>', 'Installation directory (default: current directory)')
        .option('--app-name <name>', 'Application name (default: Fleetbase)')
        .option('--non-interactive', 'Skip every prompt; use flags and safe defaults (useful for CI/CD)')
        .action(async (options: InstallFleetbaseOptions) => {
            const wizard = await loadWizard();
            await wizard(options);
        });
}
