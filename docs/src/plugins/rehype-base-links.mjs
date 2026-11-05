/**
 * Prefixes root-relative links in Markdown content (`[x](/partners/deploy/)`)
 * with Astro's `base`, so content links keep working when the site is served
 * under a sub-path such as https://biocomputingup.github.io/apicuron-cmp/.
 */
export default function rehypeBaseLinks({ base = '/' } = {}) {
  const prefix = base.replace(/\/+$/, '');
  if (!prefix) return () => {};

  const visit = (node) => {
    if (node.type === 'element' && node.tagName === 'a') {
      const href = node.properties?.href;
      if (
        typeof href === 'string' &&
        href.startsWith('/') &&
        !href.startsWith('//') &&
        !href.startsWith(`${prefix}/`)
      ) {
        node.properties.href = `${prefix}${href}`;
      }
    }
    node.children?.forEach(visit);
  };
  return (tree) => visit(tree);
}
