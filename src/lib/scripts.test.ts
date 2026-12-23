import { describe, expect, it } from 'vitest';
import { SITE_TYPES, FEATURES } from './taxonomy';
// @ts-expect-error – plain ESM build scripts without type declarations
import { parseDate, parseNewsPage } from '../../scripts/import-news.mjs';
// @ts-expect-error – plain ESM build scripts without type declarations
import { classify, mediaName } from '../../scripts/build-media.mjs';
// @ts-expect-error – plain ESM build scripts without type declarations
import { parseImages, toBase, parsePost, resolveCopiedCoordinates, refineCoordinates, typeRelations } from '../../scripts/import-visualbases.mjs';

describe('news import', () => {
  it('parses German and English date formats', () => {
    expect(parseDate('Infosperber | 27.9.26 |')).toBe('2026-09-27');
    expect(parseDate('Space4peace.blogspot – Sept 28, 2026')).toBe('2026-09-28');
    expect(parseDate('Asia Times – Mar 3, 2025')).toBe('2025-03-03');
    expect(parseDate('July 2021')).toBe('2021-07');
    expect(parseDate('no date')).toBeNull();
  });
  it('extracts title, teaser, source and date from a paragraph', () => {
    const html = '<div class="entry-content single-content"><h3>2026</h3><p><a href="https://example.org/a">Six months of <strong>US bombers</strong></a><br /> Teaser text here.<br /> Space4peace.blogspot &#8211; Sept 28, 2026</p></div></article>';
    const [n] = parseNewsPage(html, 'en');
    expect(n).toMatchObject({ title: 'Six months of US bombers', teaser: 'Teaser text here.', source: 'Space4peace.blogspot', date: '2026-09-28', url: 'https://example.org/a' });
  });
});

describe('media import', () => {
  it('classifies images by file name', () => {
    expect(classify('GE_Ramstein_10-2000.png', 'Google Earth 2000')).toMatchObject({ type: 'satellite', year: 2000 });
    expect(classify('GE_Redzikowo_20212020.png', 'Google Earth 2021')).toMatchObject({ type: 'satellite', year: 2021 });
    expect(classify('OSB_Ramstein_complete_13.png').type).toBe('map');
    expect(classify('campaign_Buchel.jpg').type).toBe('logo');
    expect(classify('2021-05-30_Stopp-Ramstein_Fahrradmarathon.jpeg').type).toBe('photo');
  });
  it('gives images with non-Latin names a unique file name', () => {
    const cyr = 'https://upload.wikimedia.org/x/1024px-%D0%90%D1%8D%D1%80%D0%BE%D0%B4%D1%80%D0%BE%D0%BC.jpg';
    const ar = 'https://upload.wikimedia.org/x/%D9%85%D8%A8%D9%86%D9%89_4.jpg';
    expect(mediaName('https://visualbases.org/wp-content/uploads/GE_Ramstein_2021.png')).toBe('ge-ramstein-2021');
    expect(mediaName(cyr)).toMatch(/^1024px-[0-9a-f]{10}$/);
    expect(mediaName(ar)).toMatch(/^4-[0-9a-f]{10}$/);
    expect(mediaName(cyr)).not.toBe(mediaName(cyr.replace('/x/', '/y/')));
    // long Wikimedia names arrive as `1920px-thumbnail.jpg`; the original file name is used
    const thumb = (f: string) => `https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/${f}/1920px-thumbnail.jpg`;
    expect(mediaName(thumb('Camp_Shaheen_2011.jpg'))).toBe('camp-shaheen-2011');
    expect(mediaName(thumb('Yokota_Air_Base_2013.jpg'))).toBe('yokota-air-base-2013');
    // a name another URL already uses gets the hash as well
    expect(mediaName('https://example.org/a/ramstein.jpg', (n: string) => n === 'ramstein')).toMatch(/^ramstein-[0-9a-f]{10}$/);
  });
  it('only keeps the project’s own uploads and full-size links', () => {
    const body = '<a href="https://visualbases.org/wp-content/uploads/GE_X_2021.png"><img src="https://visualbases.org/wp-content/uploads/GE_X_2021-150x150.png" /></a><figcaption>Google Earth 2021</figcaption>'
      + '<img src="https://visualbases.org/wp-content/uploads/pin_osb-1.png" /><img src="https://example.org/foreign.jpg" />';
    expect(parseImages(body)).toEqual([{ url: 'https://visualbases.org/wp-content/uploads/GE_X_2021.png', caption: 'Google Earth 2021' }]);
  });
});

describe('base import', () => {
  const post = (title: string, cats: string[], tags: string[] = []) =>
    toBase({ slug: 'x', title, cats, tags, lat: 52.4, lon: 0.56, zoom: 14, approx: false, wikipedia: {}, related: [], sources: [], notes: [], images: [] }, '2026-01-01T00:00:00');
  it('derives host, site type, status, presences and features and keeps the raw terms', () => {
    const b = post('UK | RAF Lakenheath', ['foreign-bases', 'airfield', 'uk'], ['bsr']);
    expect(b).toMatchObject({
      host: { country: 'GB' }, name: 'RAF Lakenheath', siteType: 'foreign-base', status: 'active', features: ['airfield'],
      presences: [{ nation: 'US', role: 'stationing', via: 'bsr' }], region: 'united-kingdom', listedIn: ['bsr'],
      origin: { lastmod: '2026-01-01', terms: { categories: ['foreign-bases', 'airfield', 'uk'], tags: ['bsr'] } },
    });
  });
  it('treats "Closed Base" as a status, not as a site type', () => {
    expect(post('CA | Argentia', ['closed', 'airfield'], ['us'])).toMatchObject({ siteType: 'military-base', status: 'closed' });
    expect(post('IQ | Al Asad', ['closed', 'foreign-bases'], ['us'])).toMatchObject({ siteType: 'foreign-base', status: 'closed' });
  });
  it('separates host country and territory and recognises own overseas territories', () => {
    expect(post('PR | Aguada', ['foreign-bases'], ['us'])).toMatchObject({ host: { country: 'US', territory: 'PR' }, siteType: 'overseas-base' });
    expect(post('US | Guam: Naval Base', ['foreign-bases'], ['us'])).toMatchObject({ host: { country: 'US', territory: 'GU' }, siteType: 'overseas-base' });
    expect(post('GL | Pituffik Air Base', ['foreign-bases'], ['us'])).toMatchObject({ host: { country: 'DK', territory: 'GL' }, siteType: 'foreign-base' });
    expect(post('FR | Martinique: Pôle', ['foreign-bases'], ['fr'])).toMatchObject({ host: { country: 'FR', territory: 'MQ' }, siteType: 'overseas-base' });
  });
  it('maps "Use:" tags to functions and infrastructure, "Active:" tags to activities', () => {
    const b = post('DE | X', ['shared-bases', 'telecommunications'], ['listening', 'fac_radar', 'defender-2020', 'defender-2021', 'atlantic-resolve', 'campaign', 'nato', 'de']);
    expect(b.features).toEqual(['telecom-station', 'signals-intelligence', 'radar-station']);
    expect(b.activities).toEqual(['defender-europe-20', 'defender-europe-21', 'atlantic-resolve']);
    expect(b.themes).toEqual(['resistance']);
    expect(b.organisations).toEqual(['nato']);
    expect(b.presences).toEqual([{ nation: 'DE', role: 'co-user', via: 'tag' }]);
  });
  it('derives the US presence of "USA Global Base" and summary entries', () => {
    expect(post('US | Hawaii: Lualualei', ['us-global', 'telecommunications'], ['fac_radar'])).toMatchObject({ siteType: 'domestic-global', presences: [{ nation: 'US', via: 'site-type' }] });
    expect(post('DE | U.S. Army Garrison Ansbach (Σ)', ['meta-site'], ['us']).siteType).toBe('garrison');
    expect(post('JP | Okinawa (Σ)', ['meta-site'], ['us']).siteType).toBe('region-cluster');
    expect(post('SE | Overview new US access in Sweden', ['shared-bases']).siteType).toBe('region-cluster');
  });
  it('types the untyped "related" links', () => {
    const list = [
      { id: 'g', siteType: 'garrison', related: [{ slug: 'm' }] },
      { id: 'm', siteType: 'foreign-base' },
      { id: 'f', siteType: 'special-facility', related: ['m'] },
      { id: 'n', siteType: 'foreign-base', related: ['m'] },
    ];
    const out = typeRelations(list);
    expect(out.find((b: { id: string }) => b.id === 'm').relations).toEqual([{ type: 'member-of', id: 'g' }]);
    expect(out.find((b: { id: string }) => b.id === 'f').relations).toEqual([{ type: 'part-of', id: 'm' }]);
    expect(out.find((b: { id: string }) => b.id === 'n').relations).toEqual([{ type: 'related', id: 'm' }]);
    expect(out.find((b: { id: string }) => b.id === 'g').relations).toBeUndefined();
  });
});

describe('coordinates', () => {
  const post = (slug: string, links: string[]) =>
    `<article class="post category-europe"><h1 class="entry-title">IT | ${slug}</h1><div class="entry-content single-content">${links
      .map((l) => `<a href="https://www.openstreetbrowser.org/#map=13/${l}&categories=military">x</a>`)
      .join('')}</div></article>`;
  it('takes the post’s own map link when the first one belongs to another post', () => {
    const aviano = parsePost(post('aviano', ['46.0348/12.5963']), 'aviano');
    const ghedi = parsePost(post('ghedi', ['46.0348/12.5963', '45.4310/10.2981']), 'ghedi');
    expect(resolveCopiedCoordinates([aviano, ghedi])).toEqual(['ghedi']);
    expect([ghedi.lat, ghedi.lon]).toEqual([45.431, 10.2981]);
    expect([aviano.lat, aviano.lon]).toEqual([46.0348, 12.5963]);
  });
  it('leaves identical coordinates alone if there is no alternative link', () => {
    const a = parsePost(post('a', ['14.3820/-87.6179']), 'a');
    const b = parsePost(post('b', ['14.3820/-87.6179']), 'b');
    expect(resolveCopiedCoordinates([a, b])).toEqual([]);
  });
  describe('coarse map links and explicit coordinates', () => {
    /** a post with a map link at zoom `z` and further lines of the post body */
    const rich = (slug: string, link: string, z: number, extra: string[]) =>
      `<article class="post category-europe"><h1 class="entry-title">NL | ${slug}</h1><div class="entry-content single-content"><p><a href="https://www.openstreetbrowser.org/#map=${z}/${link}&categories=military">x</a></p>${extra.map((e) => `<p>${e}</p>`).join('')}</div></article>`;
    const run = (...posts: ReturnType<typeof parsePost>[]) => refineCoordinates(posts);

    it('takes a precise text coordinate near a coarse map link (Aruba)', () => {
      const aruba = parsePost(rich('aruba', '12.5894/-69.9654', 11, ['12.50363, -70.01266']), 'aruba');
      expect(run(aruba)).toEqual([{ slug: 'aruba', from: 'text', km: 10.8 }]);
      expect([aruba.lat, aruba.lon, aruba.positionFrom]).toEqual([12.50363, -70.01266, 'text']);
      expect(toBase(aruba, undefined).positionFrom).toBe('text');
    });

    it('reads Google Earth links, also with an encoded space', () => {
      const p = parsePost(rich('ta', '55.0000/24.3000', 11, ['<a href="https://earth.google.com/web/search/55.0093,%2024.3921">earth</a>']), 'ta');
      expect(run(p)[0]?.from).toBe('google-earth');
      expect([p.lat, p.lon]).toEqual([55.0093, 24.3921]);
    });

    it('keeps the map link if it is precise, or the explicit coordinate is rounded, far away, ambiguous or another post’s', () => {
      const precise = parsePost(rich('a', '12.5894/-69.9654', 13, ['12.50363, -70.01266']), 'a');
      const rounded = parsePost(rich('b', '49.6863/11.8189', 11, ['<a href="https://earth.google.com/web/search/49.7,11.9">earth</a>']), 'b');
      const typo = parsePost(rich('c', '19.9062/-75.0961', 11, ['19.93, 75.17']), 'c');
      const ambiguous = parsePost(rich('d', '18.1491/-65.3045', 11, ['18.129612, -65.411158', '<a href="https://earth.google.com/web/search/18.1800,-65.2000">e</a>']), 'd');
      const neighbour = parsePost(rich('e', '11.5000/43.1000', 11, ['11.5413, 43.1626']), 'e');
      const owner = parsePost(rich('f', '11.5413/43.1626', 15, []), 'f');
      expect(run(precise, rounded, typo, ambiguous, neighbour, owner)).toEqual([]);
      expect([neighbour.lat, neighbour.lon]).toEqual([11.5, 43.1]);
    });

    it('ignores hand-geocoded posts', () => {
      const p = { ...parsePost(rich('g', '10.0000/10.0000', 9, ['10.0123, 10.0123']), 'g'), approx: true };
      expect(run(p)).toEqual([]);
    });
  });

  it('normalises outdated country codes', () => {
    const base = (title: string) => toBase({ slug: 'x', title, cats: [], tags: [], lat: 1, lon: 1, zoom: 14, approx: false, wikipedia: {}, related: [], sources: [], notes: [], images: [] }, undefined);
    expect(base('RP | Mount Santa Rita').host.country).toBe('PH');
    expect(base('UK | RAF Fairford').host.country).toBe('GB');
    expect(base('RKS | Camp Bondsteel').host.country).toBe('XK');
  });
});

describe('deployment', () => {
  it('removes image files with unsettled rights from the build output', async () => {
    // @ts-expect-error – Node built-ins are untyped here (no @types/node dependency)
    const fs = await import('node:fs/promises');
    // @ts-expect-error – see above
    const os = await import('node:os');
    // @ts-expect-error – see above
    const path = await import('node:path');
    // @ts-expect-error – plain ESM build script without type declarations
    const { pruneUnclearMedia } = await import('../../scripts/prerender.mjs');
    const dist = await fs.mkdtemp(path.join(os.tmpdir(), 'vb-dist-'));
    await fs.mkdir(path.join(dist, 'media'));
    for (const f of ['a.webp', 'a-480.webp', 'b.webp', 'b-480.webp']) await fs.writeFile(path.join(dist, 'media', f), 'x');
    const media = {
      u1: { src: 'media/a.webp', thumb: 'media/a-480.webp', rights: 'own-archive' },
      u2: { src: 'media/b.webp', thumb: 'media/b-480.webp', rights: 'unclear' },
      u3: { src: 'media/c.webp', thumb: 'media/c-480.webp', rights: 'unclear' }, // never processed – no file
    };
    expect(await pruneUnclearMedia(dist, media)).toBe(2);
    expect((await fs.readdir(path.join(dist, 'media'))).sort()).toEqual(['a-480.webp', 'a.webp']);
    await fs.rm(dist, { recursive: true });
  });
});

describe('404 page', () => {
  it('uses absolute links and contains a valid script', async () => {
    // @ts-expect-error – plain ESM build script without type declarations
    const { notFoundPage } = await import('../../scripts/prerender.mjs');
    const html: string = notFoundPage();
    expect(html).toContain('href="https://acephali92.github.io/VisualBases/#/atlas"');
    expect(html).not.toMatch(/href="\.\.?\//);
    const script = html.split('<script>')[1].split('</script>')[0];
    expect(() => new Function(script)).not.toThrow();
  });
  it('static pages carry a CSP that allows their inline script by hash only', async () => {
    // @ts-expect-error – plain ESM build script without type declarations
    const { notFoundPage, withCsp } = await import('../../scripts/prerender.mjs');
    // @ts-expect-error – Node built-ins are untyped here (no @types/node dependency)
    const { createHash } = await import('node:crypto');
    const html: string = withCsp(notFoundPage());
    const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)![1];
    const script = html.split('<script>')[1].split('</script>')[0];
    expect(csp).toContain(`script-src 'sha256-${createHash('sha256').update(script).digest('base64')}'`);
    expect(csp.split('; ').find((d) => d.startsWith('script-src'))).not.toContain('unsafe');
    expect(withCsp('<meta charset="utf-8"><p>x</p>')).toContain("script-src 'none'");
  });
});

describe('precache budget', () => {
  it('counts the entry script and every preloaded chunk as app shell', async () => {
    // @ts-expect-error – plain ESM build script without type declarations
    const { shellFiles, precacheEntries } = await import('../../scripts/check-precache.mjs');
    const html = '<script type="module" crossorigin src="./assets/index-A.js"></script>\n<link rel="modulepreload" crossorigin href="./assets/i18n.svelte-B.js">\n<link rel="modulepreload" crossorigin href="./assets/taxonomy-C.js">\n<link rel="icon" href="./icons/icon.svg">\n<script type="application/ld+json">{}</script>';
    expect(shellFiles(html)).toEqual(['assets/index-A.js', 'assets/i18n.svelte-B.js', 'assets/taxonomy-C.js']);
    expect(precacheEntries('[{url:"a.js",revision:null},{url:"b.css",revision:"1"},{url:"a.js",revision:null}]')).toEqual(['a.js', 'b.css']);
  });
});

describe('launch check', () => {
  it('requires the legal notice and finds leaked images and an outdated report', async () => {
    const { missingImprintFields } = await import('./legal');
    expect(missingImprintFields({ name: '', address: [], email: 'x', responsibleForContent: '' })).toEqual(['name', 'address', 'email', 'responsibleForContent']);
    expect(missingImprintFields({ name: 'Verein e. V.', address: ['Str. 1', '12345 Ort'], email: 'info@example.org', responsibleForContent: 'A. B., Str. 1, 12345 Ort' })).toEqual([]);
    // @ts-expect-error – plain ESM build script without type declarations
    const { leakedMedia, reportAge } = await import('../../scripts/launch-check.mjs');
    const media = { u1: { src: 'media/a.webp', thumb: 'media/a-480.webp', rights: 'unclear' }, u2: { src: 'media/b.webp', thumb: 'media/b-480.webp', rights: 'own-archive' } };
    expect(leakedMedia(media, '{"src":"media/b.webp"}', new Set())).toEqual([]);
    expect(leakedMedia(media, '{"thumb":"media/a-480.webp"}', new Set())).toEqual(['media/a.webp']);
    expect(leakedMedia(media, '', new Set(['media/a.webp']))).toEqual(['media/a.webp']);
    expect(reportAge([{ date: '2026-11-01' }], new Date('2026-11-08'))).toBe(7);
    expect(reportAge([{ date: '2026-11-08' }], new Date('2026-11-08T17:45:00Z'))).toBe(0); // same day, later hour
    expect(reportAge([])).toBeNull();
  });
});

describe('node scripts', () => {
  it('load in plain Node (type stripping needs explicit .ts imports down the chain)', async () => {
    // @ts-expect-error – Node built-ins are untyped here (no @types/node dependency)
    const { execFileSync } = await import('node:child_process');
    const files = ['scripts/research/wikidata.mjs', 'scripts/research/osm-check.mjs', 'scripts/research/bsr.mjs', 'scripts/research/wiki-refs.mjs', 'scripts/research/summarize.mjs', 'scripts/research/merge.mjs', 'scripts/validate-data.mjs', 'scripts/migration-report.mjs', 'scripts/lib/resolve.mjs', 'scripts/lib/export.mjs', 'scripts/lib/geo-check.mjs', 'scripts/launch-check.mjs'];
    const code = `for (const f of ${JSON.stringify(files)}) await import('./' + f);`;
    expect(() => execFileSync('node', ['--input-type=module', '-e', code], { stdio: 'pipe' })).not.toThrow();
  });
});

describe('exports', () => {
  it('carry the CC BY 4.0 licence and the new classification', async () => {
    // @ts-expect-error – Node built-ins are untyped here (no @types/node dependency)
    const { execSync } = await import('node:child_process');
    // @ts-expect-error – see above
    const fs = await import('node:fs');
    execSync('node scripts/build-data.mjs', { stdio: 'ignore' });
    const geo = JSON.parse(fs.readFileSync('public/data/bases.geojson', 'utf8'));
    expect(geo.metadata.license).toBe('CC-BY-4.0');
    expect(geo.metadata.schema).toBe('visualbases-taxonomy-v2');
    expect(geo.metadata.attribution).toContain('visualbases.org');
    expect(geo.features).toHaveLength(geo.metadata.count);
    // Büchel as example; the expected values come from the record itself, so a change on
    // visualbases.org cannot block the weekly data import
    const f = geo.features.find((x: { id: string }) => x.id === 'buechel-nato-air-base');
    const p = f.properties as { siteType: string; status: string; host: { country: string }; features: string[] };
    expect(SITE_TYPES.map((t) => t.id)).toContain(p.siteType);
    expect(p.host.country).toMatch(/^[A-Z]{2}$/);
    expect(p.features.length).toBeGreaterThan(0);
    expect(f.properties.lat).toBeUndefined();
    expect(fs.readFileSync('public/data/LICENSE.txt', 'utf8')).toContain('CC BY 4.0');

    const csv: string[] = fs.readFileSync('public/data/bases.csv', 'utf8').replace(/^\ufeff/, '').trim().split('\n');
    const head = csv[0].split(',');
    expect(head).toEqual(expect.arrayContaining(['id', 'host_country', 'host_territory', 'site_type', 'status', 'stationing_nations', 'co_users', 'infrastructure', 'civil_use', 'functions', 'arrangements', 'themes', 'activities', 'evidence', 'corrections', 'issues']));
    expect(csv.length - 1).toBe(geo.metadata.count);
    const row = csv.find((l) => l.startsWith('buechel-nato-air-base,'))!.split(',');
    const ofKind = (kind: string) => p.features.filter((x) => FEATURES.find((t) => t.id === x)!.kind === kind).join(';');
    expect(row[head.indexOf('infrastructure')]).toBe(ofKind('infrastructure'));
    expect(row[head.indexOf('arrangements')]).toBe(ofKind('arrangement'));
    expect(row[head.indexOf('site_type')]).toBe(p.siteType);

    const tax = JSON.parse(fs.readFileSync('public/data/taxonomy.json', 'utf8'));
    expect(tax.siteType.map((t: { id: string }) => t.id)).toContain('shared-base');
  });
});
