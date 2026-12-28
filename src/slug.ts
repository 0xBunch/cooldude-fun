// Filename helpers. "Rocket Dodge.html" -> title "Rocket Dodge", slug "rocket-dodge".

export function baseName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '');
}

export function toSlug(base: string): string {
  return base
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Share links use a tidier name than the slug: cooldude.fun/arcade#pizzaplanet.
// Pick a short one for a long title here. The slug stays the leaderboard key.
const PICKED_LINKS = new Map([['monty-s-world-cup-shootout', 'montywc']]);

export function toLink(slug: string): string {
  return PICKED_LINKS.get(slug) ?? slug.replaceAll('-', '');
}
