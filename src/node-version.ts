/**
 * The Node.js check `bin/flb` runs before it loads anything else. It has no imports, so it runs on
 * versions the rest of the CLI cannot (the CLI uses fs.openAsBlob and other APIs newer than Node 18).
 */

/** package.json `engines.node` */
export const MIN_NODE = '20.10.0';

/** Why this Node.js cannot run flb, or null when it can. */
export function nodeTooOld(version: string): string | null {
    const [major, minor] = version.replace(/^v/, '').split('.').map(Number);
    const [minMajor, minMinor] = MIN_NODE.split('.').map(Number);
    if (major > minMajor || (major === minMajor && minor >= minMinor)) {
        return null;
    }
    return `flb needs Node.js ${MIN_NODE.replace(/\.0$/, '')} or later; this is Node.js ${version.replace(/^v?/, 'v')}.`;
}
