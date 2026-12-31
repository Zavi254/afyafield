export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesSearch(term: string, ...fields: string[]): boolean {
  const tokens = normalizeSearch(term).split(' ').filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = normalizeSearch(fields.join(' '));
  return tokens.every((token) => haystack.includes(token));
}
