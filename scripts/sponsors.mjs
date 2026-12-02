import { readFileSync } from 'node:fs';

// Sponsors live in content/sponsors.json; the homepage renders them as static HTML at build time so
// search engines read them without JavaScript. Paid links carry rel="sponsored" as Google requires.
const { sponsors } = JSON.parse(readFileSync(new URL('../content/sponsors.json', import.meta.url), 'utf8'));

const escape = value => String(value).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

for (const sponsor of sponsors) {
  const url = new URL(sponsor.url);
  if (url.protocol !== 'https:') throw new Error(`Sponsor link must use HTTPS: ${sponsor.name}`);
  for (const file of [sponsor.logo.light, sponsor.logo.dark]) {
    if (!/^\/assets\/sponsors\/[a-z0-9-]+\.(?:svg|png|webp)$/.test(file)) throw new Error(`Sponsor logo must be under /assets/sponsors/: ${sponsor.name}`);
  }
  if (!sponsor.tagline?.zh || !sponsor.tagline?.en) throw new Error(`Sponsor needs a Chinese and an English tagline: ${sponsor.name}`);
}

export const hasSponsors = sponsors.length > 0;

export function sponsorItems(lang) {
  return sponsors.map(({ name, url, logo, tagline }) => {
    const height = 20;
    const width = Math.round((logo.width / logo.height) * height);
    const image = (file, theme) => `<img class="sponsor-logo sponsor-logo-${theme}" src="${escape(file)}" width="${width}" height="${height}" alt="${escape(name)}">`;
    return `<li><a class="sponsor-card" href="${escape(url)}" target="_blank" rel="sponsored noopener">${image(logo.light, 'light')}${image(logo.dark, 'dark')}<span>${escape(tagline[lang])}</span></a></li>`;
  }).join('');
}
