import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, afterEach } from 'vitest';
import { bump } from '../../src/commands/bump.js';
import { CliError } from '../../src/util.js';
import { tempDir } from './helpers.js';

describe('bump', () => {
    let root: string;

    function write(name: string, content: object | string) {
        const file = path.join(root, name);
        const data = typeof content === 'string' ? content : JSON.stringify(content, null, 4) + '\n';
        fs.writeFileSync(file, data);
    }

    function read(name: string) {
        return JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
    }

    afterEach(() => {
        if (root) {
            fs.rmSync(root, { recursive: true, force: true });
        }
    });

    it('bumps an exact version across extension.json, package.json and composer.json', () => {
        root = tempDir('flb-bump-');
        write('extension.json', { name: 'Fleet Insights', version: '1.2.3' });
        write('package.json', { name: '@acme/insights-engine', version: '1.2.3' });
        write('composer.json', { name: 'acme/insights', version: '1.2.3' });

        const next = bump(root, '2.0.0');
        expect(next).toBe('2.0.0');
        expect(read('extension.json').version).toBe('2.0.0');
        expect(read('package.json').version).toBe('2.0.0');
        expect(read('composer.json').version).toBe('2.0.0');
    });

    it('strips a leading v from an exact version', () => {
        root = tempDir('flb-bump-');
        write('extension.json', { name: 'Test', version: '1.0.0' });
        write('package.json', { name: '@acme/test', version: '1.0.0' });

        expect(bump(root, 'v1.1.0')).toBe('1.1.0');
        expect(read('extension.json').version).toBe('1.1.0');
    });

    it('increments patch, minor and major', () => {
        root = tempDir('flb-bump-');
        write('extension.json', { name: 'Test', version: '1.2.3' });
        write('package.json', { name: '@acme/test', version: '1.2.3' });

        expect(bump(root, 'patch')).toBe('1.2.4');
        expect(read('extension.json').version).toBe('1.2.4');

        expect(bump(root, 'minor')).toBe('1.3.0');
        expect(read('extension.json').version).toBe('1.3.0');

        expect(bump(root, 'major')).toBe('2.0.0');
        expect(read('extension.json').version).toBe('2.0.0');
    });

    it('increments prerelease with the default preid and a custom one', () => {
        root = tempDir('flb-bump-');
        write('extension.json', { name: 'Test', version: '1.2.3' });
        write('package.json', { name: '@acme/test', version: '1.2.3' });

        expect(bump(root, 'prerelease')).toBe('1.2.4-beta.0');
        expect(read('extension.json').version).toBe('1.2.4-beta.0');

        expect(bump(root, 'prerelease', 'rc')).toBe('1.2.4-rc.0');
        expect(read('extension.json').version).toBe('1.2.4-rc.0');
    });

    it('skips composer.json when it has no version field', () => {
        root = tempDir('flb-bump-');
        write('extension.json', { name: 'Test', version: '1.0.0' });
        write('package.json', { name: '@acme/test', version: '1.0.0' });
        write('composer.json', { name: 'acme/test' }); // no version

        bump(root, '1.1.0');
        expect(read('extension.json').version).toBe('1.1.0');
        expect(read('package.json').version).toBe('1.1.0');
        expect(read('composer.json').version).toBeUndefined();
    });

    it('preserves existing indentation', () => {
        root = tempDir('flb-bump-');
        const raw = '{\n\t"name": "Test",\n\t"version": "1.0.0"\n}\n';
        write('extension.json', raw);
        write('package.json', { name: '@acme/test', version: '1.0.0' });

        bump(root, '1.1.0');
        const updated = fs.readFileSync(path.join(root, 'extension.json'), 'utf8');
        expect(updated).toContain('\t"version": "1.1.0"');
    });

    it('throws when the current version is not semver and a release type is requested', () => {
        root = tempDir('flb-bump-');
        write('extension.json', { name: 'Test', version: 'latest' });

        expect(() => bump(root, 'patch')).toThrow(CliError);
        expect(() => bump(root, 'patch')).toThrow(/is not semver/);
    });

    it('throws when the target is neither a version nor a release type', () => {
        root = tempDir('flb-bump-');
        write('extension.json', { name: 'Test', version: '1.0.0' });

        expect(() => bump(root, 'next')).toThrow(/not a version or one of/);
        expect(() => bump(root, '1.0')).toThrow(/not a version or one of/);
    });

    it('throws when extension.json is missing', () => {
        root = tempDir('flb-bump-');
        expect(() => bump(root, '1.0.0')).toThrow();
    });

    it('increments premajor, preminor and prepatch', () => {
        root = tempDir('flb-bump-');
        write('extension.json', { name: 'Test', version: '1.2.3' });
        write('package.json', { name: '@acme/test', version: '1.2.3' });

        expect(bump(root, 'prepatch')).toBe('1.2.4-beta.0');
        expect(read('extension.json').version).toBe('1.2.4-beta.0');

        expect(bump(root, 'preminor')).toBe('1.3.0-beta.0');
        expect(read('extension.json').version).toBe('1.3.0-beta.0');

        expect(bump(root, 'premajor')).toBe('2.0.0-beta.0');
        expect(read('extension.json').version).toBe('2.0.0-beta.0');
    });
});
