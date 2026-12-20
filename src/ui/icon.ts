// Icons come from the skin. Until a picture exists, a plain letter is shown.
const files = import.meta.glob<{ icon?: (n: string) => string }>('./skin/icons.ts', { eager: true });
const own = Object.values(files)[0]?.icon;
export function icon(name: string): string {
  const s = own?.(name); if (s) return s;
  return `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#2f8fe8" stroke="#15161c" stroke-width="5"/><text x="32" y="43" text-anchor="middle" font-size="32" font-weight="800" fill="#fff" font-family="sans-serif">${name[0]?.toUpperCase() ?? '?'}</text></svg>`;
}
