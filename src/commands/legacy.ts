import type { Command } from 'commander';
import { log } from '../output.js';

/**
 * v1 commands that are gone, kept as hidden stubs that say what replaced them.
 */
export const MOVED: [string, string][] = [
    ['set-auth', 'flb login --token (the token is kept in ~/.fleetbase/config.json; nothing is written to .npmrc or auth.json any more)'],
    ['generate-token', 'flb token create --name <name> --scopes publish --show-token'],
    ['resend-verification', 'flb verify --resend'],
    ['bundle', 'flb build'],
    ['bundle-upload', 'flb publish'],
    ['upload-bundle', 'flb publish'],
    ['unpublish', 'flb release yank <version>'],
    ['version-bump', 'flb bump <version|major|minor|patch|premajor|preminor|prepatch|prerelease>'],
    ['version', 'flb --version'],
];

export function register(program: Command): void {
    for (const [name, replacement] of MOVED) {
        program
            .command(name, { hidden: true })
            .allowUnknownOption()
            .allowExcessArguments()
            .action(() => {
                log.error(`flb ${name} was removed in CLI v2.`);
                log.info(`Use: ${replacement}`);
                process.exitCode = 1;
            });
    }
}
