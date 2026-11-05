// Conventional Commits drive release-please: feat → minor, fix → patch, `!` → major.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Long URLs and generated attribution lines in bodies are fine.
    'body-max-line-length': [0],
    'footer-max-line-length': [0],
  },
};
