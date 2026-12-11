import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { listingChanges } from '../../src/commands/listing.js';
import { createProgram } from '../../src/program.js';
import { TOKEN, capture, fakeRegistry, flb, reset, tempDir, useTempHome, writeConfig } from './helpers.js';

const listing = (overrides: Record<string, unknown> = {}) => ({
    id: 'ext_1',
    slug: 'acme-insights',
    name: 'Acme Insights',
    status: 'draft',
    organization: { id: 'org_1', slug: 'acme', name: 'Acme' },
    packages: [{ kind: 'npm', name: '@acme/insights-engine' }],
    readiness: { ready: false, missing: ['The listing needs a subtitle.', 'The listing needs an icon.'] },
    ...overrides,
});

describe('listingChanges', () => {
    it('maps flags to API fields, splits lists and clears with ""', () => {
        expect(listingChanges({ subtitle: 'Fleet analytics', promotionalText: 'Fast', tags: 'fleet, analytics', icon: 'chart-line', website: 'https://acme.test', repo: '' })).toEqual({
            subtitle: 'Fleet analytics',
            promotional_text: 'Fast',
            tags: ['fleet', 'analytics'],
            fa_icon: 'chart-line',
            website_url: 'https://acme.test',
            repo_url: null,
        });
    });

    it('reads --file and --description-file; flags win over the file', () => {
        const dir = tempDir();
        fs.writeFileSync(path.join(dir, 'listing.json'), JSON.stringify({ subtitle: 'From file', category: 'telematics' }));
        fs.writeFileSync(path.join(dir, 'DESCRIPTION.md'), '# Acme\n\nLong text.\n');
        expect(listingChanges({ file: 'listing.json', descriptionFile: 'DESCRIPTION.md', subtitle: 'From flag' }, dir)).toEqual({ subtitle: 'From flag', category: 'telematics', description: '# Acme\n\nLong text.' });
    });

    it('reads --promotional-text-file, and takes --terms for tos_url', () => {
        const dir = tempDir();
        fs.writeFileSync(path.join(dir, 'OVERVIEW.html'), '<p>Overview</p>\n');
        expect(listingChanges({ promotionalTextFile: 'OVERVIEW.html', terms: 'https://acme.test/terms' }, dir)).toEqual({ promotional_text: '<p>Overview</p>', tos_url: 'https://acme.test/terms' });
        expect(listingChanges({ terms: 'https://acme.test/terms', tos: 'https://acme.test/terms' })).toEqual({ tos_url: 'https://acme.test/terms' });
        expect(() => listingChanges({ terms: 'https://acme.test/a', tos: 'https://acme.test/b' })).toThrow(/same field/);
    });

    it('sets highlights and setup steps from repeated flags or --file, and clears them with ""', () => {
        expect(listingChanges({ highlight: ['Live positions', ' Trip history '], setupStep: ['Open Settings', 'Paste the key'] })).toEqual({
            highlights: ['Live positions', 'Trip history'],
            setup_steps: ['Open Settings', 'Paste the key'],
        });
        expect(listingChanges({ highlight: [''] })).toEqual({ highlights: null });

        const dir = tempDir();
        fs.writeFileSync(path.join(dir, 'listing.json'), JSON.stringify({ highlights: ['From file'], setup_steps: ['Step one'] }));
        expect(listingChanges({ file: 'listing.json', setupStep: ['From flag'] }, dir)).toEqual({ highlights: ['From file'], setup_steps: ['From flag'] });
    });

    it('refuses more than five items, or items that are empty or too long', () => {
        expect(() => listingChanges({ highlight: ['1', '2', '3', '4', '5', '6'] })).toThrow(/highlights takes at most 5 points/);
        expect(() => listingChanges({ setupStep: ['ok', ''] })).toThrow(/setup_steps takes at most 5 steps/);
        expect(() => listingChanges({ highlight: ['x'.repeat(121)] })).toThrow(/1 to 120 characters/);
        const dir = tempDir();
        fs.writeFileSync(path.join(dir, 'listing.json'), JSON.stringify({ highlights: 'not a list' }));
        expect(() => listingChanges({ file: 'listing.json' }, dir)).toThrow(/highlights takes/);
    });

    it('refuses unknown fields in the file and a bad hosting value', () => {
        const dir = tempDir();
        fs.writeFileSync(path.join(dir, 'listing.json'), JSON.stringify({ price: 100 }));
        expect(() => listingChanges({ file: 'listing.json' }, dir)).toThrow(/Unknown listing field\(s\) in listing.json: price/);
        expect(() => listingChanges({ hosting: 'everywhere' })).toThrow(/--hosting/);
    });
});

describe('flb listing', () => {
    beforeEach(() => {
        useTempHome();
        writeConfig({ tokens: { 'registry.test:8000': TOKEN } });
    });
    afterEach(reset);

    it('update PATCHes the fields and prints what is still missing', async () => {
        const { requests } = fakeRegistry({
            'PATCH /v1/publisher/extensions/acme-insights': (request) => listing({ subtitle: request.body.subtitle, readiness: { ready: false, missing: ['The listing needs an icon.'] } }),
        });
        const out = capture();
        expect(await flb('listing', 'update', '--extension', 'acme-insights', '--subtitle', 'Fleet analytics', '--tags', 'fleet,analytics')).toBe(0);
        expect(requests[0].body).toEqual({ subtitle: 'Fleet analytics', tags: ['fleet', 'analytics'] });
        expect(requests[0].headers.authorization).toBe(`Bearer ${TOKEN}`);
        expect(out.stderr).toMatch(/Updated subtitle, tags on acme-insights/);
        expect(out.stderr).toMatch(/still needed[\s\S]*The listing needs an icon/);
    });

    it('update sends repeated --highlight and --setup-step flags as lists', async () => {
        const { requests } = fakeRegistry({ 'PATCH /v1/publisher/extensions/acme-insights': listing({ readiness: { ready: true, missing: [] } }) });
        capture();
        expect(await flb('listing', 'update', '-x', 'acme-insights', '--highlight', 'Live positions', '--highlight', 'Trip history', '--setup-step', 'Open Settings')).toBe(0);
        expect(requests[0].body).toEqual({ highlights: ['Live positions', 'Trip history'], setup_steps: ['Open Settings'] });
    });

    it('update --help describes promotional text as the overview and description as the short text', async () => {
        const update = createProgram().commands.find((c) => c.name() === 'listing')!.commands.find((c) => c.name() === 'update')!;
        const help = update.helpInformation().replace(/\s+/g, ' ');
        expect(help).toMatch(/--promotional-text <value> overview shown on the extension page/);
        expect(help).toMatch(/--description <value> short description, used in search/);
        expect(help).toMatch(/--description-file <file> read the description from a file \(text or HTML\)/);
        expect(help).not.toMatch(/Markdown/);
        expect(help).toMatch(/--highlight <text>/);
        expect(help).toMatch(/--setup-step <text>/);
        expect(help).toMatch(/--terms <value>/);
    });

    it('update says when the listing is ready, and needs at least one field', async () => {
        fakeRegistry({ 'PATCH /v1/publisher/extensions/acme-insights': listing({ readiness: { ready: true, missing: [] } }) });
        let out = capture();
        expect(await flb('listing', 'update', '-x', 'acme-insights', '--icon', 'flask')).toBe(0);
        expect(out.stderr).toMatch(/ready/);

        out = capture();
        expect(await flb('listing', 'update', '-x', 'acme-insights')).toBe(1);
        expect(out.stderr).toMatch(/Nothing to change/);
    });

    it('an unknown category points at flb listing categories', async () => {
        fakeRegistry({ 'PATCH /v1/publisher/extensions/acme-insights': { status: 422, body: { errors: ['Unknown category nope.'], fields: { category: ['Unknown category nope.'] } } } });
        const out = capture();
        expect(await flb('listing', 'update', '-x', 'acme-insights', '--category', 'nope')).toBe(1);
        expect(out.stderr).toMatch(/flb listing categories/);
    });

    it('show prints the listing and its readiness; list shows readiness counts', async () => {
        fakeRegistry({
            'GET /v1/publisher/extensions/acme-insights': listing({ subtitle: 'Fleet analytics', tags: ['fleet'], description: 'Short text', promotional_text: 'The long overview.' }),
            'GET /v1/publisher/extensions': [listing(), listing({ slug: 'other', readiness: { ready: true, missing: [] } })],
        });
        let out = capture();
        expect(await flb('listing', 'show', '-x', 'acme-insights')).toBe(0);
        expect(out.stdout).toMatch(/subtitle\s+Fleet analytics/);
        expect(out.stdout).toMatch(/description\s+Short text/);
        expect(out.stdout).toMatch(/\n\nThe long overview\.\n/);
        expect(out.stderr).toMatch(/The listing needs a subtitle/);

        out = capture();
        expect(await flb('listing', 'list')).toBe(0);
        expect(out.stdout).toMatch(/acme-insights.*2 missing/);
        expect(out.stdout).toMatch(/other.*yes/);
    });
});
