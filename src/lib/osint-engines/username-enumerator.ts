/**
 * Username enumerator - generates probable username variations from a real name.
 */

export function generateUsernameVariations(name: string): string[] {
  const parts = name
    .toLowerCase()
    .replace(/[^a-z\s-]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean);

  if (parts.length === 0) return [];

  const variations = new Set<string>();

  if (parts.length === 1) {
    const p = parts[0];
    variations.add(p);
    variations.add(`${p}1`);
    variations.add(`${p}_`);
    variations.add(`the${p}`);
    variations.add(`${p}dev`);
    return [...variations];
  }

  const first = parts[0];
  const last = parts[parts.length - 1];
  const firstInitial = first[0];
  const lastInitial = last[0];

  // Common patterns
  variations.add(`${first}${last}`);
  variations.add(`${first}.${last}`);
  variations.add(`${first}_${last}`);
  variations.add(`${first}-${last}`);
  variations.add(`${firstInitial}${last}`);
  variations.add(`${first}${lastInitial}`);
  variations.add(`${firstInitial}.${last}`);
  variations.add(`${firstInitial}_${last}`);
  variations.add(`${last}${first}`);
  variations.add(`${last}.${first}`);
  variations.add(`${last}_${first}`);
  variations.add(`${last}${firstInitial}`);
  variations.add(`${first}${last}dev`);
  variations.add(`${firstInitial}${last}${first.length}`);

  // With numbers
  for (const v of [...variations]) {
    variations.add(`${v}1`);
  }

  return [...variations].slice(0, 20);
}

/**
 * Score a username match against the original name.
 */
export function scoreUsernameMatch(username: string, name: string): number {
  const parts = name.toLowerCase().split(/[\s-]+/);
  const lower = username.toLowerCase();
  let score = 0;

  for (const part of parts) {
    if (lower.includes(part)) score += 30;
    if (lower.startsWith(part[0])) score += 10;
  }

  if (lower.length < 20) score += 10;
  if (/^[a-z]+$/.test(lower)) score += 5;

  return Math.min(score, 100);
}
