import { describe, expect, it } from 'vitest';
import { VOCABULARIES, LEGACY_FILTERS, SITE_TYPE, TERRITORY_SOVEREIGN, colorGroup, label, ids, SITE_TYPES, FEATURES, ACTIVITY_GROUPS, ACTIVITIES, type Term } from './taxonomy';
// @ts-expect-error – plain ESM build script without type declarations
import { resolveBases, evidenceOf, relation, sourceLevelOf } from '../../scripts/lib/resolve.mjs';
import sourceBases from '../../data/bases.json';
import claimsFile from '../../data/claims.json';
import researchSources from '../../data/research/sources.json';
import corrections from '../../data/corrections.json';
import i18nSource from './i18n.svelte.ts?raw';
import i18nEnSource from './i18n-en.ts?raw';
import type { Base, SourceRecord } from './types';
import { sourceRecord } from './fixtures';
import frozenRecords from './fixtures/frozen-records.json';
import { verdictsOf, groupsWith, uniformVerdict } from './verdicts';

const src = sourceBases as unknown as SourceRecord[];
const { bases: all, problems } = resolveBases(src, { claims: claimsFile.claims, research: researchSources, corrections }) as { bases: Base[]; problems: unknown[] };
// named examples run on records frozen on 2026-12-19 (with the real claims and research), so that a change
// on visualbases.org cannot block the weekly data import; rules for any dataset are tested on `all`
const frozen = frozenRecords.records as unknown as SourceRecord[];
const byId = new Map((resolveBases(frozen, { claims: claimsFile.claims, research: researchSources, corrections }).bases as Base[]).map((b) => [b.id, b]));

describe('vocabulary', () => {
  it('has unique, URL-safe IDs and complete German and English labels and definitions', () => {
    for (const [dim, list] of Object.entries(VOCABULARIES)) {
      const seen = new Set<string>();
      for (const t of list as readonly Term[]) {
        expect(seen.has(t.id), `${dim}: duplicate ${t.id}`).toBe(false);
        seen.add(t.id);
        expect(t.id, `${dim}: ${t.id}`).toMatch(/^[A-Za-z0-9-]+$/);
        expect(t.label.de?.trim(), `${dim}.${t.id} de`).toBeTruthy();
        expect(t.label.en?.trim(), `${dim}.${t.id} en`).toBeTruthy();
        if (t.info) expect(Boolean(t.info.de?.trim() && t.info.en?.trim()), `${dim}.${t.id} info`).toBe(true);
      }
    }
  });
  it('defines every site type, feature and activity group', () => {
    for (const t of [...SITE_TYPES, ...FEATURES, ...ACTIVITY_GROUPS]) expect(t.info, t.id).toBeTruthy();
    for (const a of ACTIVITIES) expect(ids(ACTIVITY_GROUPS)).toContain(a.group);
  });
  it('maps every old filter value to existing new values', () => {
    for (const map of Object.values(LEGACY_FILTERS)) for (const { key, values } of Object.values(map)) {
      const dim = { kinds: 'siteType', status: 'status', facilities: 'feature', themes: 'theme', activities: 'activityGroup' }[key] as keyof typeof VOCABULARIES;
      for (const v of values) expect(ids(VOCABULARIES[dim] as readonly Term[]), `${key}=${v}`).toContain(v);
    }
  });
  it('knows the sovereign state of every territory used in the data', () => {
    for (const b of src) if (b.host.territory) expect(TERRITORY_SOVEREIGN[b.host.territory]).toBe(b.host.country);
  });
  it('falls back to the ID for unknown terms instead of a blank label', () => {
    expect(label('siteType', 'shared-base', 'de')).toBe('Gemeinsam genutzte Basis');
    expect(label('siteType', 'nope', 'en')).toBe('nope');
  });
});

describe('translations', () => {
  it('German and English UI dictionaries have the same keys', () => {
    const block = (source: string, name: string) => {
      const start = source.indexOf(`const ${name}`);
      const end = source.indexOf('\n};', start);
      return new Set([...source.slice(start, end).matchAll(/^\s+'([\w.-]+)':/gm)].map((m) => m[1]));
    };
    const de = block(i18nSource, 'de = {');
    const en = block(i18nEnSource, 'en: Dict = {');
    expect(de.size).toBeGreaterThan(100);
    expect([...de].filter((k) => !en.has(k))).toEqual([]);
    expect([...en].filter((k) => !de.has(k))).toEqual([]);
  });
});

describe('separation of dimensions', () => {
  it('no record carries the old mixed values', () => {
    for (const b of src) {
      expect(['closed', 'hotspot', 'usglobal']).not.toContain(b.siteType);
      expect(b.themes.every((t) => ['resistance', 'drone-warfare', 'environment'].includes(t))).toBe(true);
      expect('kind' in b || 'nations' in b || 'facilities' in b || 'sharedWith' in b || 'country' in b).toBe(false);
    }
  });
  it('status is independent of the site type', () => {
    const closedTypes = new Set(all.filter((b) => b.status === 'closed').map((b) => b.siteType));
    expect(closedTypes.size).toBeGreaterThan(1);
  });
  it('closed sites are grey on the map, summary entries are rings', () => {
    expect(colorGroup({ siteType: 'foreign-base', status: 'closed' })).toBe('closed');
    expect(colorGroup({ siteType: 'garrison', status: 'active' })).toBe('aggregate');
    expect(colorGroup({ siteType: 'shared-base', status: 'active' })).toBe('shared');
  });
  it('host country and stationing nation are separate', () => {
    expect(relation('US', { country: 'DE' })).toBe('foreign');
    expect(relation('US', { country: 'US', territory: 'GU' })).toBe('own-territory');
    expect(relation('US', { country: 'US' })).toBe('domestic');
  });
  it('allows several stationing nations and co-users', () => {
    const djibouti = byId.get('armed-forces-djibouti')!;
    expect(djibouti.presences.map((p) => p.nation)).toEqual(expect.arrayContaining(['US', 'FR', 'JP', 'CN', 'IT']));
    expect(djibouti.presences.find((p) => p.nation === 'IT')!.role).toBe('co-user');
  });
});

describe('test cases from the assignment', () => {
  it('Naval Air Station Argentia: former base in Canada, US, airfield', () => {
    const b = byId.get('nas-argentia-newfoundland')!;
    expect(b).toMatchObject({ host: { country: 'CA' }, status: 'closed', features: ['airfield'], scope: 'foreign' });
    expect(b.presences).toEqual([expect.objectContaining({ nation: 'US', role: 'stationing', relation: 'foreign' })]);
    // the source only says "Closed Base": the form of use is not invented
    expect(b.siteType).toBe('military-base');
    expect(b.basis.siteType).toBe('derived');
    expect(b.issues).toContain('site-type-from-status');
  });
  it('Büchel: shared base in Germany, US, airfield, nuclear sharing (an arrangement, not a facility)', () => {
    const b = byId.get('buechel-nato-air-base')!;
    expect(b).toMatchObject({ host: { country: 'DE' }, siteType: 'shared-base', status: 'active', scope: 'foreign', themes: ['resistance'] });
    expect(b.presences.map((p) => p.nation)).toEqual(['US']);
    expect(b.features).toEqual(['airfield', 'nuclear-sharing']);
    expect(FEATURES.find((f) => f.id === 'nuclear-sharing')!.kind).toBe('arrangement');
    expect(FEATURES.find((f) => f.id === 'airfield')!.kind).toBe('infrastructure');
  });
  it('Lualualei: US site with global role on US territory is a context site, not a foreign base', () => {
    const b = byId.get('naval-radio-transmitter-lualualei')!;
    expect(b).toMatchObject({ host: { country: 'US' }, siteType: 'domestic-global', scope: 'domestic' });
    expect(b.presences).toEqual([expect.objectContaining({ nation: 'US', relation: 'domestic', via: 'site-type' })]);
    expect(SITE_TYPE[b.siteType].color).not.toBe('foreign');
    // a telecommunications station is not automatically a listening station
    expect(b.features).toContain('telecom-station');
    expect(b.features).not.toContain('signals-intelligence');
    // Hawaii is filed under "Asia" on visualbases.org – flagged, not silently changed
    expect(b.continent).toBe('asia');
    expect(b.issues).toContain('continent-check');
  });
});

describe('claims layer', () => {
  it('all claims apply cleanly to the current data', () => expect(problems).toEqual([]));
  it('accepted corrections change the value and keep the original visible', () => {
    const b = byId.get('base-aerienne-188-djibouti')!;
    expect(b.presences.map((p) => p.nation)).toEqual(['FR']);
    expect(b.corrections![0]).toMatchObject({ field: 'presences', from: [{ nation: 'US', role: 'stationing', via: 'tag' }] });
    expect(b.evidence?.nation).toBe('corrected');
    expect(byId.get('sarajevo-military-airport')!.host.country).toBe('BA');
    expect(byId.get('kabul-isaf-headquarters')!).toMatchObject({ status: 'closed', basis: { status: 'claim' }, period: { to: '2021-09' } });
  });
  it('proposed claims change nothing but are shown and mark the statement as disputed', () => {
    const b = byId.get('pae-du-lamentin-guadeloupe')!;
    expect(b.host).toMatchObject({ country: 'FR', territory: 'GP' });
    expect(b.proposals?.[0]).toMatchObject({ field: 'host', value: { territory: 'MQ' } });
    expect(b.evidence?.position).toBe('disputed');
    const rec = sourceRecord({ id: 'p', status: 'closed' });
    const r = resolveBases([rec], { claims: [{ id: 'c', base: 'p', field: 'status', op: 'set', value: 'unknown', status: 'proposed', statement: { de: 'x', en: 'x' }, sources: ['https://x'] }], research: [{ base: 'p', url: 'https://x' }] });
    expect(r.bases[0]).toMatchObject({ status: 'closed', evidence: { status: 'disputed' } });
  });
  it('position and name corrections keep the original visible', () => {
    const c = byId.get('creech-air-force-base')!;
    const claim = claimsFile.claims.find((x) => x.base === 'creech-air-force-base' && x.field === 'position')!.value as { lat: number; lon: number };
    expect([c.lat, c.lon]).toEqual([claim.lat, claim.lon]);
    expect(c.corrections?.find((x) => x.field === 'position')?.from).toEqual({ lat: 36.5692, lon: -115.3722 });
    expect(c.evidence?.position).toBe('corrected');
    const pc = byId.get('puerto-castilla-honduras')!;
    expect(pc).toMatchObject({ name: 'Puerto Castilla (Honduras)', approx: true });
    expect(byId.get('stock-barracks-illesheim')!.name).toBe('Illesheim: Storck Barracks');
    expect(byId.get('de-kl-warrior-preparation-center')!.issues).toContain('duplicate-entry');
    expect(byId.get('khmeimim-ab')!.status).toBe('unknown');
  });
  it('an obsolete claim is reported as a warning instead of applied twice, and does not block the import', () => {
    const claim = (extra: object) => ({ id: 'c', base: 'z', status: 'accepted', decided: '2026-11-07', statement: { de: 'x', en: 'x' }, sources: ['https://x'], ...extra });
    const run = (rec: SourceRecord, c: object) => resolveBases([rec], { claims: [claim(c)], research: [{ base: 'z', url: 'https://x' }] });
    // visualbases.org has made the same correction: set, add and remove
    for (const [rec, c] of [
      [sourceRecord({ id: 'z', status: 'closed' }), { field: 'status', op: 'set', value: 'closed' }],
      [sourceRecord({ id: 'z', lat: 50, lon: 8 }), { field: 'position', op: 'set', value: { lat: 50, lon: 8, precision: 'site' } }],
      [sourceRecord({ id: 'z', presences: [{ nation: 'US', role: 'stationing', via: 'tag' }] }), { field: 'presences', op: 'add', value: { nation: 'US', role: 'stationing' } }],
      [sourceRecord({ id: 'z', presences: [] }), { field: 'presences', op: 'remove', value: { nation: 'DE' } }],
    ] as [SourceRecord, object][]) {
      const r = run(rec, c);
      expect(r.problems).toEqual([]);
      expect(r.notices.map((n: { rule: string }) => n.rule)).toEqual(['claim-obsolete']);
      expect(r.bases[0].corrections).toBeUndefined();
    }
    // a claim that does not fit for another reason stays an error
    const bad = run(sourceRecord({ id: 'z', presences: [] }), { field: 'presenceForm', op: 'set', value: { nation: 'US', form: 'rotational' } });
    expect(bad.problems.map((p: { rule: string }) => p.rule)).toEqual(['claim-apply']);
  });
});

describe('presence form', () => {
  const claim = (value: object, extra: object = {}) => ({ id: 'f', base: 'f', field: 'presenceForm', op: 'set', value, status: 'accepted', decided: '2026-11-08', statement: { de: 'x', en: 'x' }, sources: ['https://x'], ...extra });
  const research = [{ base: 'f', url: 'https://x', method: 'manual', verdict: 'supports', supports: ['presence'] }];
  it('a claim sets the form of one presence and keeps the original visible, the evidence stays as it is', () => {
    const rec = sourceRecord({ id: 'f', presences: [{ nation: 'US', role: 'stationing', via: 'tag' }, { nation: 'GB', role: 'stationing', via: 'tag' }] });
    const r = resolveBases([rec], { claims: [claim({ nation: 'US', form: 'access' })], research });
    expect(r.problems).toEqual([]);
    const b = r.bases[0] as Base;
    expect(b.presences.map((p) => [p.nation, p.form, p.formVia])).toEqual([['US', 'access', 'claim'], ['GB', undefined, undefined]]);
    expect(b.corrections![0]).toMatchObject({ field: 'presenceForm', from: { nation: 'US', form: null }, to: { nation: 'US', form: 'access' } });
    // a refinement, not a correction of the presence: the checked source still confirms it
    expect(b.evidence?.presence).toBe('confirmed');
  });
  it('a claim for a state without presence, or a form already set, is reported', () => {
    const rec = sourceRecord({ id: 'f' });
    expect(resolveBases([rec], { claims: [claim({ nation: 'FR', form: 'access' })], research }).problems.map((p: { rule: string }) => p.rule)).toEqual(['claim-apply']);
    const twice = [claim({ nation: 'US', form: 'access' }), claim({ nation: 'US', form: 'access' }, { id: 'g' })];
    // the second one finds the form already set: obsolete, a warning (two such claims are a claim-duplicate error in the validator)
    expect(resolveBases([rec], { claims: twice, research }).notices.map((p: { rule: string }) => p.rule)).toEqual(['claim-obsolete']);
  });
  it('presences at closed sites are historical (derived), a documented form wins', () => {
    const rec = sourceRecord({ id: 'f', status: 'closed', presences: [{ nation: 'US', role: 'stationing', via: 'tag' }, { nation: 'DE', role: 'stationing', via: 'tag' }] });
    const b = resolveBases([rec], { claims: [claim({ nation: 'DE', form: 'rotational' })], research }).bases[0] as Base;
    expect(b.presences.map((p) => [p.nation, p.form, p.formVia])).toEqual([['US', 'historical', 'status'], ['DE', 'rotational', 'claim']]);
    expect((resolveBases([sourceRecord({ id: 'f' })], {}).bases[0] as Base).presences[0].form).toBeUndefined();
  });
  it('the dataset: access, rotation and closed sites are told apart', () => {
    const form = (id: string, nation = 'US') => byId.get(id)!.presences.find((p) => p.nation === nation)?.form;
    expect(form('s-kiruna')).toBe('access');
    expect(form('palanquero-ab')).toBe('access');
    expect(form('robertson-barracks')).toBe('rotational');
    expect(form('rudninkai-litauen', 'DE')).toBe('planned');
    for (const id of ['kabul-isaf-headquarters', 'bagram-air-base']) expect(form(id)).toBe('historical');
    // rule for any dataset: at closed sites a presence is historical unless a claim documents its form
    for (const b of all.filter((x) => x.status === 'closed')) for (const p of b.presences) if (p.formVia !== 'claim') expect(p.form, `${b.id} ${p.nation}`).toBe('historical');
  });
});

describe('verdicts per statement group', () => {
  it('reads one verdict for all groups, or per group where they differ', () => {
    expect(verdictsOf({ supports: ['presence', 'status'], verdict: 'contradicts' })).toEqual({ presence: 'contradicts', status: 'contradicts' });
    const split = { supports: ['presence', 'nation', 'status'], verdict: 'contradicts' as const, verdicts: { presence: 'supports' as const, nation: 'supports' as const } };
    expect(verdictsOf(split)).toEqual({ presence: 'supports', nation: 'supports', status: 'contradicts' });
    expect(groupsWith(split, 'supports')).toEqual(['presence', 'nation']);
    expect(uniformVerdict(split)).toBe(false);
    // verdicts may name a group that is not in supports
    expect(verdictsOf({ supports: ['presence'], verdict: 'supports', verdicts: { position: 'context' } })).toEqual({ presence: 'supports', position: 'context' });
  });
  it('a split verdict yields different evidence states per group', () => {
    const src = { method: 'manual', url: 'x', supports: ['presence', 'status'], verdict: 'contradicts', verdicts: { presence: 'supports' } };
    expect(evidenceOf([src])).toEqual({ presence: 'confirmed', status: 'disputed' });
  });
  it('a source cited by a correction is set aside only for the groups the correction changes', () => {
    const src = { method: 'manual', url: 'x', supports: ['presence', 'status'], verdict: 'supports' };
    expect(evidenceOf([src], { corrected: ['status'], cited: new Map([['x', new Set(['status'])]]) })).toEqual({ presence: 'confirmed', status: 'corrected' });
    // the dataset: the name correction of Storck Barracks no longer hides the source on the presence
    expect(byId.get('stock-barracks-illesheim')!.evidence?.presence).toBe('confirmed');
    expect(byId.get('shamsi-airfield-pakistan')!.evidence).toMatchObject({ presence: 'confirmed', status: 'corrected' });
  });
});

describe('evidence level of a site', () => {
  const lvl = (p: Record<string, unknown>) => sourceLevelOf({ sources: [], ...p }).level;
  const manual = (verdict: string, supports = ['presence']) => ({ method: 'manual', verdict, supports, url: 'https://x', publisher: 'P', accessed: '2026-11-07' });
  it('ranks checked evidence on presence or nation above links from visualbases.org and Wikipedia', () => {
    expect(lvl({ evidence: { presence: 'confirmed' }, research: [manual('supports')] })).toBe('verified');
    expect(lvl({ evidence: { nation: 'corrected' } })).toBe('verified');
    expect(lvl({ evidence: { presence: 'confirmed', nation: 'disputed' } })).toBe('disputed');
    expect(lvl({ evidence: { status: 'confirmed' }, research: [manual('supports', ['status'])] })).toBe('context');
    expect(lvl({ sources: [{ url: 'https://a' }], wikipedia: { en: 'x' } })).toBe('source-listed');
    expect(lvl({ wikipedia: { en: 'x' } })).toBe('wikipedia-only');
    expect(lvl({ wikipedia: {} })).toBe('none');
  });
  it('names the checked source behind the level', () => {
    expect(sourceLevelOf({ sources: [], evidence: { presence: 'confirmed' }, research: [manual('context'), manual('supports')] }).key).toEqual({ publisher: 'P', url: 'https://x', accessed: '2026-11-07', published: undefined });
  });
  it('the dataset: every record has a level, every verified one a dated key source', () => {
    for (const b of all) expect(ids(VOCABULARIES.sourceLevel), b.id).toContain(b.sourceLevel);
    for (const b of all.filter((x) => x.sourceLevel === 'verified')) expect(b.keySource?.accessed, b.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(all.filter((b) => b.sourceLevel === 'verified').length).toBeGreaterThanOrEqual(199);
  });
});

describe('evidence', () => {
  const s = (verdict: string, supports: string[], method = 'manual', url = 'u') => ({ verdict, supports, method, url });
  it('derives a state per statement group without scores', () => {
    expect(evidenceOf([s('supports', ['presence', 'nation'])])).toEqual({ presence: 'confirmed', nation: 'confirmed' });
    expect(evidenceOf([s('context', ['status'])])).toEqual({ status: 'context' });
    expect(evidenceOf([s('contradicts', ['nation'])])).toEqual({ nation: 'disputed' });
    expect(evidenceOf([s('supports', ['nation'], 'auto')])).toEqual({});
    expect(evidenceOf([s('contradicts', ['nation'], 'manual', 'x')], { corrected: ['nation'], cited: new Map([['x', new Set(['nation'])]]) })).toEqual({ nation: 'corrected' });
  });
  it('unreviewed automatic matches never count as evidence', () => {
    for (const b of all) for (const [k, v] of Object.entries(b.evidence ?? {})) {
      if (v === 'confirmed') expect(b.research!.some((r) => r.method === 'manual' && verdictsOf(r)[k] === 'supports'), `${b.id} ${k}`).toBe(true);
    }
  });
});

describe('relations', () => {
  it('members point to their summary entry and facilities to their base', () => {
    expect(byId.get('ramstein-air-base')!.relations).toEqual(expect.arrayContaining([{ type: 'member-of', id: 'kaiserslautern-ramstein-community' }]));
    expect(byId.get('kaiserslautern-ramstein-community')!.includes).toContain('ramstein-air-base');
    expect(byId.get('kleine-brogel-nuclear')!.relations).toEqual([{ type: 'part-of', id: 'kleine-brogel-air-base' }]);
    expect(byId.get('kleine-brogel-air-base')!.hasParts).toEqual(['kleine-brogel-nuclear']);
  });
});
