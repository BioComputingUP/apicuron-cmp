/**
 * Minimal semver range matching (no dependency, so Angular apps embedding the
 * library get no CommonJS warning). Supports `x.y.z` versions with an optional
 * pre-release, and ranges made of `||`-separated sets of space-separated
 * comparators: `^1.2.3`, `~1.2.3`, `>=1.2.3`, `>1.2.3`, `<=1.2.3`, `<1.2.3`,
 * `=1.2.3` or `1.2.3`. Missing minor/patch parts count as 0.
 */
type Version = { major: number; minor: number; patch: number; pre: string };

const VERSION_RE = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

export function parseVersion(input: string): Version | null {
  const m = VERSION_RE.exec(input.trim());
  if (!m) return null;
  return { major: +m[1], minor: +(m[2] ?? 0), patch: +(m[3] ?? 0), pre: m[4] ?? '' };
}

export function compareVersions(a: Version, b: Version): number {
  for (const key of ['major', 'minor', 'patch'] as const) {
    if (a[key] !== b[key]) return a[key] < b[key] ? -1 : 1;
  }
  // A pre-release sorts before its release (1.0.0-rc.1 < 1.0.0).
  if (a.pre === b.pre) return 0;
  if (!a.pre) return 1;
  if (!b.pre) return -1;
  return a.pre < b.pre ? -1 : 1;
}

const bump = (v: Version, part: 'major' | 'minor' | 'patch'): Version => ({
  major: part === 'major' ? v.major + 1 : v.major,
  minor: part === 'major' ? 0 : part === 'minor' ? v.minor + 1 : v.minor,
  patch: part === 'patch' ? v.patch + 1 : 0,
  pre: ''
});

type Comparator = (v: Version) => boolean;

function parseComparator(token: string): Comparator[] | null {
  const m = /^(\^|~|>=|<=|>|<|=)?(.+)$/.exec(token);
  const base = m && parseVersion(m[2]);
  if (!m || !base) return null;
  const cmp = (v: Version) => compareVersions(v, base);
  switch (m[1]) {
    case '^': {
      const upper = bump(base, base.major > 0 ? 'major' : base.minor > 0 ? 'minor' : 'patch');
      return [(v) => cmp(v) >= 0, (v) => compareVersions(v, upper) < 0];
    }
    case '~': {
      const upper = bump(base, 'minor');
      return [(v) => cmp(v) >= 0, (v) => compareVersions(v, upper) < 0];
    }
    case '>=':
      return [(v) => cmp(v) >= 0];
    case '<=':
      return [(v) => cmp(v) <= 0];
    case '>':
      return [(v) => cmp(v) > 0];
    case '<':
      return [(v) => cmp(v) < 0];
    default:
      return [(v) => cmp(v) === 0];
  }
}

/** True when `version` is inside `range`; false for anything unparseable. */
export function satisfies(version: string, range: string): boolean {
  const v = parseVersion(version);
  if (!v) return false;
  return range.split('||').some((set) => {
    const tokens = set.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return false;
    const comparators = tokens.map(parseComparator);
    if (comparators.some((c) => c === null)) return false;
    return comparators.every((c) => (c as Comparator[]).every((test) => test(v)));
  });
}
