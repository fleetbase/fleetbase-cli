import fs from 'node:fs';
import path from 'node:path';
import semver from 'semver';
import { type ListingBlock, listingPayload, validateListing } from './listing-manifest.js';
import { CliError } from './util.js';

/**
 * extension.json, checked locally against the same rules as the service's `manifest`,
 * `compat`, `package_names` and `version` checks, so `flb build` fails before an upload would.
 * Schema: the registry's `resources/schemas/extension.schema.json` (fleetbase/registry, draft 2020-12).
 */

/**
 * Strict SemVer 2.0.0: the parsed, canonical form (build metadata included) must equal the
 * input, which rejects loose forms such as `v1.0.0` or `=1.0.0`. Replaces a regex that CodeQL
 * flagged for exponential backtracking on long numeric prerelease identifiers.
 */
export function isSemver(version: string): boolean {
    const parsed = semver.parse(version);
    if (!parsed) {
        return false;
    }
    const canonical = parsed.build.length > 0 ? `${parsed.version}+${parsed.build.join('.')}` : parsed.version;

    return canonical === version;
}
export const NPM_NAME = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
// Composer's vendor/package rule, written so each separator is required between alphanumeric
// runs: the same language as Composer's `[a-z0-9]([_.-]?[a-z0-9]+)*` form without its
// exponential backtracking (CodeQL js/redos).
export const COMPOSER_NAME = /^[a-z0-9]+(?:[_.-][a-z0-9]+)*\/[a-z0-9]+(?:(?:[_.]|-{1,2})[a-z0-9]+)*$/;
const RANGE_CHARS = /^[0-9A-Za-z.*^~<>=|! +-]+$/;
const CHANNELS = ['stable', 'beta'];

export interface ExtensionManifest {
    name: string;
    version: string;
    description?: string;
    engine?: string;
    api?: string;
    /** Version ranges this release works with: the console, core-api and other extensions it needs (package name → range). */
    compat?: { console?: string; api?: string; extensions?: Record<string, string> };
    channel?: 'stable' | 'beta';
    keywords?: string[];
    repository?: string;
    license?: string;
    author?: string;
    /** The catalog listing, managed from this file (see listing-manifest.ts). */
    listing?: ListingBlock;
    [key: string]: unknown;
}

export interface LoadedExtension {
    root: string;
    manifestPath: string;
    manifest: ExtensionManifest;
    /** package.json when the manifest declares an engine */
    engine?: { name: string; version: string; file: string; json: Record<string, any> };
    /** composer.json when the manifest declares an api */
    api?: { name: string; version?: string; file: string; json: Record<string, any> };
    warnings: string[];
}

export class ManifestError extends CliError {
    constructor(readonly problems: string[], file: string) {
        super(`${file} is not valid:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    }
}

function readJson(file: string): Record<string, any> {
    let raw: string;
    try {
        raw = fs.readFileSync(file, 'utf8');
    } catch {
        throw new CliError(`${file} not found.`);
    }
    try {
        const value = JSON.parse(raw);
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            throw new Error('not an object');
        }
        return value;
    } catch (error) {
        throw new CliError(`${file} is not a JSON object (${(error as Error).message}).`);
    }
}

export function findExtensionRoot(start: string): string {
    let dir = path.resolve(start);
    for (;;) {
        if (fs.existsSync(path.join(dir, 'extension.json'))) {
            return dir;
        }
        const parent = path.dirname(dir);
        if (parent === dir) {
            throw new CliError(`No extension.json in ${path.resolve(start)} or above. Run this inside an extension, or create one with \`flb init\`.`);
        }
        dir = parent;
    }
}

/** Composer can install X.Y.Z with -alpha, -beta, -RC, -patch/-pl/-p suffixes (optionally numbered); not -next.1 and the like. */
/**
 * The registry's `Semver::COMPOSER_PATTERN` (fleetbase/registry `app/Support/Semver.php`), which its `version`
 * check applies to a release with an api: x.y.z with an optional stable/alpha/beta/RC/patch suffix and dotted
 * numbers. No `-dev`, no build metadata. `(?:[.-]?\d)*` matches what the registry's `(?:[.-]?\d+)*` does, one
 * digit at a time, so it cannot backtrack exponentially.
 */
export const COMPOSER_VERSION = /^v?\d+\.\d+\.\d+(?:-?(?:stable|beta|b|RC|alpha|a|patch|pl|p)(?:[.-]?\d)*)?$/i;

export function composerInstallable(version: string): boolean {
    return COMPOSER_VERSION.test(version);
}

export function validRange(range: string, kind: 'console' | 'api'): boolean {
    if (!RANGE_CHARS.test(range) || range.length > 100) {
        return false;
    }
    if (kind === 'console') {
        return semver.validRange(range) !== null;
    }
    // Composer ranges (the schema allows no commas or stability flags): node-semver parses them once `|` is `||`
    const normalized = range.replace(/\s*\|\|?\s*/g, ' || ');
    return semver.validRange(normalized) !== null;
}

/** Most other extensions one release may name in `compat.extensions`. */
export const MAX_COMPAT_EXTENSIONS = 20;

/** `compat.extensions`: other extensions this one needs (package name → the versions it works with). */
export function validateCompatExtensions(extensions: unknown): string[] {
    if (extensions === undefined) {
        return [];
    }
    if (!extensions || typeof extensions !== 'object' || Array.isArray(extensions)) {
        return ['`compat.extensions` must be an object of extension package names and version ranges, for example { "@fleetbase/fleetops-engine": ">=0.6" }.'];
    }
    const entries = Object.entries(extensions as Record<string, unknown>);
    const problems: string[] = [];
    if (entries.length > MAX_COMPAT_EXTENSIONS) {
        problems.push(`\`compat.extensions\` names ${entries.length} extensions; at most ${MAX_COMPAT_EXTENSIONS}.`);
    }
    for (const [name, range] of entries) {
        if (!NPM_NAME.test(name)) {
            problems.push(`\`compat.extensions\` key "${name}" is not an extension package name (for example @fleetbase/fleetops-engine).`);
        } else if (typeof range !== 'string' || !validRange(range, 'console')) {
            problems.push(`\`compat.extensions.${name}\` "${range}" is not a valid version range.`);
        }
    }
    return problems;
}

export function validateManifest(manifest: Record<string, any>): string[] {
    const problems: string[] = [];
    if (typeof manifest.name !== 'string' || manifest.name.trim() === '' || manifest.name.length > 120) {
        problems.push('`name` must be a non-empty string of at most 120 characters.');
    }
    if (typeof manifest.version !== 'string' || !isSemver(manifest.version)) {
        problems.push('`version` must be a semantic version without a leading v (for example 1.2.0).');
    }
    if (manifest.engine === undefined && manifest.api === undefined) {
        problems.push('declare `engine` (package.json) and/or `api` (composer.json).');
    }
    for (const kind of ['engine', 'api'] as const) {
        const value = manifest[kind];
        if (value === undefined) {
            continue;
        }
        const ok = typeof value === 'string' && (value === 'package.json' || value === 'composer.json' || NPM_NAME.test(value) || COMPOSER_NAME.test(value));
        if (!ok) {
            problems.push(`\`${kind}\` must be "${kind === 'engine' ? 'package.json' : 'composer.json'}" or a package name.`);
        }
    }
    if (manifest.compat !== undefined) {
        if (!manifest.compat || typeof manifest.compat !== 'object' || Array.isArray(manifest.compat)) {
            problems.push('`compat` must be an object with `console`, `api` and/or `extensions` ranges.');
        } else {
            for (const key of Object.keys(manifest.compat)) {
                if (key !== 'console' && key !== 'api' && key !== 'extensions') {
                    problems.push(`\`compat.${key}\` is not allowed (only console, api and extensions).`);
                }
            }
            problems.push(...validateCompatExtensions(manifest.compat.extensions));
            for (const kind of ['console', 'api'] as const) {
                const range = manifest.compat[kind];
                if (range !== undefined && (typeof range !== 'string' || !validRange(range, kind))) {
                    problems.push(`\`compat.${kind}\` "${range}" is not a valid ${kind === 'console' ? 'npm' : 'Composer'} version range.`);
                }
            }
        }
    }
    if (manifest.channel !== undefined && !CHANNELS.includes(manifest.channel)) {
        problems.push('`channel` must be stable or beta.');
    }
    if (manifest.keywords !== undefined && (!Array.isArray(manifest.keywords) || manifest.keywords.some((k: unknown) => typeof k !== 'string' || k === '' || (k as string).length > 64) || manifest.keywords.length > 20)) {
        problems.push('`keywords` must be at most 20 strings of 1 to 64 characters.');
    }
    problems.push(...validateListing(manifest.listing));
    return problems;
}

export function loadExtension(start = '.'): LoadedExtension {
    const root = findExtensionRoot(start);
    const manifestPath = path.join(root, 'extension.json');
    const manifest = readJson(manifestPath);
    const problems = validateManifest(manifest);
    const warnings: string[] = [];

    let engine: LoadedExtension['engine'];
    let api: LoadedExtension['api'];

    if (manifest.engine !== undefined) {
        const file = path.join(root, 'package.json');
        if (!fs.existsSync(file)) {
            problems.push('`engine` is declared but there is no package.json.');
        } else {
            const json = readJson(file);
            if (typeof json.name !== 'string' || !NPM_NAME.test(json.name)) {
                problems.push(`package.json name "${json.name}" is not a valid npm package name.`);
            } else if (manifest.engine !== 'package.json' && manifest.engine !== json.name) {
                problems.push(`\`engine\` is "${manifest.engine}" but package.json is named "${json.name}".`);
            }
            if (json.version !== manifest.version) {
                problems.push(`package.json version ${json.version} does not match extension.json version ${manifest.version} (\`flb bump\` updates both).`);
            }
            if (json.private === true) {
                warnings.push('package.json has "private": true; the engine is still packed and uploaded to the registry.');
            }
            engine = { name: json.name, version: json.version, file, json };
        }
    }

    if (manifest.api !== undefined) {
        const file = path.join(root, 'composer.json');
        if (!fs.existsSync(file)) {
            problems.push('`api` is declared but there is no composer.json.');
        } else {
            const json = readJson(file);
            if (typeof json.name !== 'string' || !COMPOSER_NAME.test(json.name)) {
                problems.push(`composer.json name "${json.name}" is not a valid Composer package name (vendor/name).`);
            } else if (manifest.api !== 'composer.json' && manifest.api !== json.name) {
                problems.push(`\`api\` is "${manifest.api}" but composer.json is named "${json.name}".`);
            }
            if (json.version !== undefined && json.version !== manifest.version) {
                problems.push(`composer.json version ${json.version} does not match extension.json version ${manifest.version} (remove it from composer.json or keep them equal; \`flb bump\` updates all three).`);
            }
            if (typeof manifest.version === 'string' && isSemver(manifest.version) && !composerInstallable(manifest.version)) {
                problems.push(`Composer cannot install version ${manifest.version}: use -alpha, -beta or -RC pre-release suffixes (no -dev, no build metadata) when the extension has an api.`);
            }
            api = { name: json.name, version: json.version, file, json };
        }
    }

    // Files the listing block names (description: README.md) must exist and fit.
    if (problems.length === 0 && manifest.listing !== undefined) {
        problems.push(...listingPayload(manifest, root).problems);
    }

    if (manifest.compat === undefined || manifest.compat.console === undefined || manifest.compat.api === undefined) {
        warnings.push('extension.json has no compat ranges for both console and api; instances of any version will be offered this release.');
    }

    if (problems.length) {
        throw new ManifestError(problems, manifestPath);
    }

    return { root, manifestPath, manifest: manifest as ExtensionManifest, engine, api, warnings };
}
