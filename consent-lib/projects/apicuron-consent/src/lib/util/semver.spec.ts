import { satisfies } from './semver';

describe('satisfies', () => {
  const cases: [string, string, boolean][] = [
    ['1.0.0', '^1.0.0', true],
    ['1.9.3', '^1.2.0', true],
    ['1.1.9', '^1.2.0', false],
    ['2.0.0', '^1.2.0', false],
    ['0.2.5', '^0.2.3', true],
    ['0.3.0', '^0.2.3', false],
    ['0.0.4', '^0.0.3', false],
    ['1.2.9', '~1.2.3', true],
    ['1.3.0', '~1.2.3', false],
    ['1.5.0', '>=1.3.0 <2.0.0', true],
    ['2.0.0', '>=1.3.0 <2.0.0', false],
    ['3.1.0', '^1.0.0 || ^3.0.0', true],
    ['2.1.0', '^1.0.0 || ^3.0.0', false],
    ['1.0.0', '1', true],
    ['1.0.0', '=1.0.0', true],
    ['2.0.0-rc.1', '^2.0.0', false],
    ['2.0.0-rc.1', '>=2.0.0-rc.0', true],
    ['not-a-version', '^1.0.0', false],
    ['1.0.0', 'garbage', false],
    ['1.0.0', '', false]
  ];

  for (const [version, range, expected] of cases) {
    it(`${version} ${expected ? 'satisfies' : 'does not satisfy'} "${range}"`, () => {
      expect(satisfies(version, range)).toBe(expected);
    });
  }
});
