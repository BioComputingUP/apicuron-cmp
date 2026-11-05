// Runs on `git commit` (see .husky/pre-commit). Each project's ESLint runs from
// its own folder so it picks up that project's config and node_modules.
import path from 'node:path';

const eslintIn = (dir) => (files) => {
  const rel = files.map((f) => JSON.stringify(path.relative(dir, f))).join(' ');
  return `sh -c 'cd ${dir} && npx eslint --max-warnings=0 ${rel.replaceAll("'", "'\\''")}'`;
};

export default {
  '*': 'prettier --write --ignore-unknown',
  'server/api/{src,libs,test}/**/*.ts': eslintIn('server/api'),
  'server/dashboard/src/**/*.{ts,html}': eslintIn('server/dashboard'),
  // ESLint 8 runs fine on the host Node; only builds and tests need Node 16.
  'consent-lib/{src,projects}/**/*.{ts,html}': eslintIn('consent-lib'),
  '*.md': 'markdownlint-cli2',
};
