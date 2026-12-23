#!/usr/bin/env node
/**
 * Download (cached) and optimise all images referenced in data/bases.json.
 *
 *   node scripts/build-media.mjs [--offline]
 *
 * Writes:
 *   public/media/<name>.webp        (max 1400 px wide)
 *   public/media/<name>-480.webp    (thumbnail)
 *   data/media.json                 (type, year, size, credit per image – keyed by original URL)
 *
 * Images come from the project's own uploads on visualbases.org (permission granted by
 * the project's author) and from Wikimedia Commons (free licences, see data/wikimedia.json).
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache/images');
const OUT = path.join(ROOT, 'public/media');
const offline = process.argv.includes('--offline');
const UA = 'VisualBases-open-data-import (+https://github.com/Acephali92/VisualBases)';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const OSM_CREDIT = '© OpenStreetMap contributors · OpenStreetBrowser';

/**
 * rights status of a newly processed image (MEDIA_RIGHTS in src/lib/taxonomy.ts). Only what is certain is
 * derived: a licence field, OpenStreetMap map views, Google Earth. Everything else starts as "unclear" and is
 * not published until an editor sets it (e.g. "own-archive") in data/media.json.
 */
export function rightsOf(meta) {
  if (meta.license) return { rights: 'free-licence' };
  if (meta.credit === OSM_CREDIT) return { rights: 'free-licence', license: 'ODbL / CC BY-SA 2.0', licenseUrl: 'https://www.openstreetmap.org/copyright' };
  if (meta.credit === 'Google Earth') return { rights: 'google-earth' };
  return { rights: 'unclear' };
}

/** classify an image by its file name and caption */
export function classify(file, caption = '') {
  const yearOf = (s) => (s.match(/\b(19[89]\d|20[0-4]\d)\b/g) ?? []).map(Number);
  if (/^(GE|GA)[_-]|^niger201|^plant_drone_base|^powidz/i.test(file)) {
    const years = yearOf(caption).length ? yearOf(caption) : yearOf(file.replace(/[_-]/g, ' '));
    return { type: 'satellite', year: years[0], credit: 'Google Earth' };
  }
  if (/^OSB[_-]/i.test(file)) return { type: 'map', credit: '© OpenStreetMap contributors · OpenStreetBrowser' };
  if (/^campaign[_-]/i.test(file)) return { type: 'logo', credit: 'Kampagne / campaign' };
  // slides, charts, infographics and maps from talks or reports
  if (/guantanomo-(titel|interventions)|pipeline|statistic|statista|webinar|military_facilities|sk_update|nato-nord|logistik|aps_afsb|artikelbild|vortrag|quadriga|rader|luftpost|defendereurope/i.test(file))
    return { type: 'document', credit: 'visualbases.org' };
  if (/wikimedia|wikipedia/i.test(file + caption)) return { type: 'photo', credit: 'Wikimedia Commons' };
  if (/flickr/i.test(file)) return { type: 'photo', credit: 'Flickr' };
  return { type: 'photo', credit: 'visualbases.org' };
}

const slugify = (s) => s.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '');

/**
 * Output file name for an image URL. Wikimedia thumbnails (`…/thumb/…/<file>/1920px-<file>`)
 * are named after the original file, because long names become `1920px-thumbnail.jpg`.
 * Letters outside ASCII are lost in slugify, so names in other scripts shrink to nothing or
 * to a shared prefix. Such names, and any name another URL already uses, get a short hash
 * of the URL appended.
 */
export function mediaName(url, isTaken = () => false) {
  const parts = url.split('?')[0].split('/');
  const file = decodeURIComponent(parts.at(parts.includes('thumb') ? -2 : -1));
  const slug = slugify(file);
  if (slug && /^[\x00-\x7f]*$/.test(file) && !isTaken(slug)) return slug;
  const hash = createHash('sha1').update(url).digest('hex').slice(0, 10);
  return slug ? `${slug}-${hash}` : hash;
}

let limitedInARow = 0;
/** after several rate-limited images in a row, stop downloading for this run (resume later) */
const MAX_LIMITED = 3;

async function download(url, file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    if (offline || limitedInARow >= MAX_LIMITED) return false;
    await sleep(400);
    let res;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(60000) });
      } catch (e) {
        console.warn(`  ! ${e.cause?.code ?? e.name} ${url}`);
        await sleep(3000);
        continue;
      }
      if (res.status !== 429) break;
      const wait = 15 * 2 ** attempt;
      console.log(`  … rate limited, waiting ${wait}s`);
      await sleep(wait * 1000);
    }
    if (res?.status === 429) {
      if (++limitedInARow >= MAX_LIMITED) console.warn('  ! rate limited repeatedly – stopping downloads for now, run again later');
      return false;
    }
    limitedInARow = 0;
    if (!res || !res.ok || !/^image\//.test(res.headers.get('content-type') ?? '')) { console.warn(`  ! ${res?.status ?? 'failed'} ${url}`); return false; }
    await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
    return true;
  }
}

async function main() {
  const bases = JSON.parse(await fs.readFile(path.join(ROOT, 'data/bases.json'), 'utf8'));
  let wiki = {};
  try { wiki = JSON.parse(await fs.readFile(path.join(ROOT, 'data/wikimedia.json'), 'utf8')); } catch { /* optional */ }

  let media = {};
  try { media = JSON.parse(await fs.readFile(path.join(ROOT, 'data/media.json'), 'utf8')); } catch { /* first run */ }

  await fs.mkdir(CACHE, { recursive: true });
  await fs.mkdir(OUT, { recursive: true });

  const jobs = new Map();
  for (const b of bases) for (const img of b.images ?? []) jobs.set(img.url, { caption: img.caption, ...classify(decodeURIComponent(img.url.split('/').pop()), img.caption) });
  let movement = {};
  try { movement = JSON.parse(await fs.readFile(path.join(ROOT, 'data/movement.json'), 'utf8')); } catch { /* optional */ }
  for (const s of movement.congress?.speakers ?? []) if (s.photo) jobs.set(`https://visualbases.org/wp-content/uploads/${s.photo}`, { caption: s.name, type: 'portrait', credit: 'visualbases.org' });
  for (const w of Object.values(wiki)) if (w?.url) jobs.set(w.url, { caption: w.title ?? '', type: 'photo', credit: w.credit, license: w.license, licenseUrl: w.licenseUrl, sourceUrl: w.page });

  let done = 0, skipped = 0;
  // entries that share a file with another URL (older runs named all long Wikimedia
  // thumbnails `1920px-thumbnail`) are rebuilt under their own names
  const bySrc = Object.groupBy(Object.keys(media), (u) => media[u].src);
  for (const urls of Object.values(bySrc)) if (urls.length > 1) for (const u of urls) delete media[u];
  // names in use by other URLs; existing entries keep their file names
  const owner = new Map(Object.entries(media).map(([u, m]) => [path.basename(m.src, '.webp'), u]));
  for (const [url, meta] of jobs) {
    const file = decodeURIComponent(url.split('/').pop().split('?')[0]);
    const name = media[url]
      ? path.basename(media[url].src, '.webp')
      : mediaName(url, (n) => owner.has(n) && owner.get(n) !== url);
    const src = path.join(CACHE, `${name}${path.extname(file)}`);
    const full = path.join(OUT, `${name}.webp`);
    const thumb = path.join(OUT, `${name}-480.webp`);
    if (media[url] && (await fs.access(full).then(() => true, () => false))) { skipped++; continue; }
    if (!(await download(url, src))) continue;
    try {
      const img = sharp(src, { animated: false }).rotate();
      const m = await img.metadata();
      // logos may be small; photos and maps below 120 px are not useful
      if (!m.width || m.width < (meta.type === 'logo' ? 80 : 120)) continue;
      const q = meta.type === 'logo' || meta.type === 'map' ? 86 : 78;
      const f = await img.clone().resize({ width: 1400, withoutEnlargement: true }).webp({ quality: q }).toFile(full);
      const t = meta.type === 'portrait'
        ? await img.clone().resize({ width: 320, height: 320, fit: 'cover', position: 'attention' }).webp({ quality: 78 }).toFile(thumb)
        : await img.clone().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 72 }).toFile(thumb);
      media[url] = {
        src: `media/${name}.webp`, thumb: `media/${name}-480.webp`,
        w: f.width, h: f.height, tw: t.width, th: t.height,
        type: meta.type, year: meta.year, credit: meta.credit,
        license: meta.license, licenseUrl: meta.licenseUrl, sourceUrl: meta.sourceUrl ?? url,
        ...rightsOf(meta),
      };
      owner.set(name, url);
      done++;
      if (done % 10 === 0) await fs.writeFile(path.join(ROOT, 'data/media.json'), JSON.stringify(media, null, 1) + '\n');
    } catch (e) {
      console.warn(`  ! ${file}: ${e.message}`);
    }
  }
  if (process.argv.includes('--prune')) {
    // drop entries and files that no base, speaker or Wikimedia record refers to any more
    for (const url of Object.keys(media)) if (!jobs.has(url)) delete media[url];
    const keep = new Set(Object.values(media).flatMap((m) => [path.basename(m.src), path.basename(m.thumb)]));
    let removed = 0;
    for (const f of await fs.readdir(OUT)) if (!keep.has(f)) { await fs.unlink(path.join(OUT, f)); removed++; }
    console.log(`  pruned ${removed} unused files`);
  }
  await fs.writeFile(path.join(ROOT, 'data/media.json'), JSON.stringify(media, null, 1) + '\n');
  console.log(`✔ media: ${done} processed, ${skipped} cached, ${Object.keys(media).length} total`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
