import { CONTACT } from './legal';

export { CONTACT };

export const REPO_URL = 'https://github.com/Acephali92/VisualBases';

/** e-mail alternative for people without a GitHub account */
export function mailUrl(subject: string, body: string): string {
  return `mailto:${CONTACT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** link to a pre-filled GitHub issue form (no backend, no tracking) */
export function issueUrl(template: 'hinweis' | 'korrektur' | 'beleg', fields: Record<string, string> = {}): string {
  const p = new URLSearchParams({ template: `${template}.yml`, ...fields });
  return `${REPO_URL}/issues/new?${p}`;
}
