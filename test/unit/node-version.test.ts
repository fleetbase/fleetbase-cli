import { describe, expect, it } from 'vitest';
import { MIN_NODE, nodeTooOld } from '../../src/node-version.js';
import pkg from '../../package.json' with { type: 'json' };

describe('nodeTooOld', () => {
    it('refuses Node.js older than engines.node', () => {
        expect(pkg.engines.node).toBe(`>=${MIN_NODE.replace(/\.0$/, '')}`);
        expect(nodeTooOld('18.15.0')).toBe('flb needs Node.js 20.10 or later; this is Node.js v18.15.0.');
        expect(nodeTooOld('20.9.0')).toMatch(/needs Node.js 20.10/);
        expect(nodeTooOld('20.10.0')).toBeNull();
        expect(nodeTooOld('22.22.2')).toBeNull();
        expect(nodeTooOld('v24.1.0')).toBeNull();
    });
});
