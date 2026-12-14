import os from 'node:os';
import type { Argument, Command, Option } from 'commander';
import { MOVED } from './commands/legacy.js';
import { VERSION } from './version.js';

/**
 * `dist/commands.json`: the command tree as data, for the CLI reference on fleetbase.io (read at a
 * pinned package version) and anything else that should not parse `--help`. Written by
 * `scripts/commands-json.mjs` during `npm run build`.
 *
 * Values that would come from the machine building it (home directory, host name, FLEETBASE_HOME,
 * FLB_STARTER_TEMPLATE) are replaced with placeholders, so every build of a version writes the same file.
 */

export const COMMANDS_JSON_SCHEMA = 1;

export interface ArgumentEntry {
    name: string;
    description: string;
    required: boolean;
    variadic: boolean;
    default?: unknown;
}

export interface OptionEntry {
    flags: string;
    long?: string;
    short?: string;
    description: string;
    /** `required`: the option needs a value; `optional`: the value may be left out; `none`: a switch */
    value: 'required' | 'optional' | 'none';
    /** the option itself must be given */
    mandatory: boolean;
    /** a `--no-…` option that turns something off */
    negate: boolean;
    /** takes several values (`<ids...>`) */
    variadic: boolean;
    default?: unknown;
    /** how the help shows the default when it is not the value itself */
    defaultDescription?: string;
    choices?: string[];
}

export interface CommandEntry {
    name: string;
    /** the full command line before the arguments, for example `flb config get` */
    command: string;
    usage: string;
    aliases: string[];
    description: string;
    arguments: ArgumentEntry[];
    options: OptionEntry[];
    commands: CommandEntry[];
    hidden: boolean;
    /** a v1 command kept as a hidden stub that names its replacement */
    removed?: { replacement: string };
}

export interface CommandsJson {
    schema: number;
    name: string;
    version: string;
    description: string;
    usage: string;
    /** options every command takes (`-r, --registry`), and the root's own (`-v, --version`) */
    options: OptionEntry[];
    commands: CommandEntry[];
    environment: Array<{ name: string; description: string }>;
    exitCodes: Array<{ code: number; description: string }>;
}

/** Environment variables the CLI reads. */
export const ENVIRONMENT: CommandsJson['environment'] = [
    { name: 'FLB_TOKEN', description: 'Personal token to use instead of the stored login; never written to disk. `flb publish` prefers it over trusted publishing.' },
    { name: 'FLB_REGISTRY', description: 'Registry Service URL, used when --registry is not given; wins over the config file.' },
    { name: 'FLEETBASE_HOME', description: 'Directory of the config file (default: ~/.fleetbase).' },
    { name: 'FLB_OIDC_AUDIENCE', description: "Audience of the GitHub OIDC token for trusted publishing (default: the registry's host name)." },
    { name: 'FLB_STARTER_TEMPLATE', description: 'Default of `flb init --template` (default: https://github.com/fleetbase/starter-extension.git).' },
    { name: 'FLB_DEBUG', description: 'When set, unexpected errors print their stack trace.' },
    { name: 'CI', description: '`true` turns prompts off, as does running without a terminal: commands then fail with the flag to pass instead.' },
    { name: 'NO_COLOR', description: 'When set, output is not coloured.' },
    { name: 'GITHUB_ACTIONS', description: 'Set by GitHub Actions; `flb publish` then explains how to enable trusted publishing when it has no token.' },
    { name: 'ACTIONS_ID_TOKEN_REQUEST_URL', description: 'Set by GitHub Actions in a job with `permissions: id-token: write`; `flb publish` then uses trusted publishing unless FLB_TOKEN is set or --no-oidc is given.' },
    { name: 'ACTIONS_ID_TOKEN_REQUEST_TOKEN', description: 'Set by GitHub Actions with ACTIONS_ID_TOKEN_REQUEST_URL; authenticates the OIDC token request.' },
    { name: 'GITHUB_REPOSITORY', description: 'Set by GitHub Actions; named in the hint when no trusted publisher matches the workflow.' },
    { name: 'GITHUB_WORKFLOW_REF', description: 'Set by GitHub Actions; its workflow file is named in the hint when no trusted publisher matches.' },
    { name: 'GITHUB_REF', description: 'Set by GitHub Actions; named in the hint when no trusted publisher matches.' },
];

export const EXIT_CODES: CommandsJson['exitCodes'] = [
    { code: 0, description: 'Success.' },
    { code: 1, description: 'An error, failed registry checks, or a submit the registry refused.' },
    { code: 2, description: 'The release was still checking when --timeout ran out (publish, release status --watch, release submit).' },
    { code: 130, description: 'A confirmation prompt was declined.' },
];

/** Replace values from the machine that builds the file with placeholders. */
export function placeholders(value: string): string {
    let result = value;
    const home = os.homedir();
    if (process.env.FLEETBASE_HOME) {
        result = result.split(process.env.FLEETBASE_HOME).join('~/.fleetbase');
    }
    if (process.env.FLB_STARTER_TEMPLATE) {
        result = result.split(process.env.FLB_STARTER_TEMPLATE).join('https://github.com/fleetbase/starter-extension.git');
    }
    if (home && home !== '/') {
        result = result.split(home).join('~');
    }
    // only where the host name is the value (the `flb login --name` default): a short host name could
    // otherwise match inside ordinary words
    const host = os.hostname();
    if (host) {
        result = result.split(`flb on ${host}`).join('flb on <hostname>');
        if (result === host) {
            result = '<hostname>';
        }
    }
    return result;
}

function clean(value: unknown): unknown {
    if (typeof value === 'string') {
        return placeholders(value);
    }
    if (Array.isArray(value)) {
        return value.map(clean);
    }
    return value;
}

function option(entry: Option): OptionEntry {
    return {
        flags: placeholders(entry.flags),
        ...(entry.long ? { long: entry.long } : {}),
        ...(entry.short ? { short: entry.short } : {}),
        description: placeholders(entry.description),
        value: entry.required ? 'required' : entry.optional ? 'optional' : 'none',
        mandatory: Boolean(entry.mandatory),
        negate: Boolean(entry.negate),
        variadic: Boolean(entry.variadic),
        ...(entry.defaultValue !== undefined ? { default: clean(entry.defaultValue) } : {}),
        ...(entry.defaultValueDescription ? { defaultDescription: placeholders(entry.defaultValueDescription) } : {}),
        ...(entry.argChoices ? { choices: entry.argChoices } : {}),
    };
}

function argument(entry: Argument): ArgumentEntry {
    return {
        name: entry.name(),
        description: placeholders(entry.description),
        required: entry.required,
        variadic: entry.variadic,
        ...(entry.defaultValue !== undefined ? { default: clean(entry.defaultValue) } : {}),
    };
}

const removed = new Map(MOVED);

function command(entry: Command, parents: string[]): CommandEntry {
    const path = [...parents, entry.name()];
    const hidden = Boolean((entry as Command & { _hidden?: boolean })._hidden);
    const replacement = parents.length === 1 ? removed.get(entry.name()) : undefined;
    return {
        name: entry.name(),
        command: path.join(' '),
        usage: placeholders(entry.usage()),
        aliases: entry.aliases(),
        description: placeholders(entry.description()),
        arguments: entry.registeredArguments.map(argument),
        options: entry.options.map(option),
        commands: entry.commands.map((child) => command(child, path)),
        hidden,
        ...(replacement && hidden ? { removed: { replacement } } : {}),
    };
}

/** The tree of `program` (from createProgram) as `dist/commands.json` holds it. */
export function commandTree(program: Command): CommandsJson {
    return {
        schema: COMMANDS_JSON_SCHEMA,
        name: program.name(),
        version: VERSION,
        description: placeholders(program.description()),
        usage: placeholders(program.usage()),
        options: program.options.map(option),
        commands: program.commands.map((child) => command(child, [program.name()])),
        environment: ENVIRONMENT,
        exitCodes: EXIT_CODES,
    };
}
