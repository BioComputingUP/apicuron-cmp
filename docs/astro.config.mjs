// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import rehypeBaseLinks from './src/plugins/rehype-base-links.mjs';

// Published on GitHub Pages under /apicuron-cmp/ (see .github/workflows/docs.yml).
const site = 'https://biocomputingup.github.io';
const base = '/apicuron-cmp';

// https://astro.build/config
export default defineConfig({
  site,
  base,
  markdown: {
    rehypePlugins: [[rehypeBaseLinks, { base }]],
  },
  integrations: [
    starlight({
      title: 'APICURON CMP',
      description:
        'Documentation for the APICURON Consent Management Platform: an auditable, event-sourced system to collect and query GDPR consent.',
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/BioComputingUP/apicuron-cmp' },
      ],
      sidebar: [
        {
          label: 'For partner developers',
          items: [
            {
              label: 'Understand',
              items: [
                { label: 'Overview', slug: 'partners/overview' },
                { label: 'Core concepts', slug: 'partners/concepts' },
              ],
            },
            {
              label: 'Set up',
              items: [
                { label: 'Deploy', slug: 'partners/deploy' },
                { label: 'Configuration', slug: 'partners/configuration' },
                { label: 'Register with ORCID', slug: 'partners/orcid' },
                { label: 'Create the first admin', slug: 'partners/first-admin' },
              ],
            },
            {
              label: 'Integrate',
              items: [
                { label: 'Embed the consent widget', slug: 'partners/embed-widget' },
                { label: 'Receive webhooks', slug: 'partners/webhooks' },
                { label: 'Query consent', slug: 'partners/query-consent' },
                { label: 'Integrating with APICURON', slug: 'partners/apicuron' },
              ],
            },
            {
              label: 'Reference',
              items: [
                { label: 'REST API', slug: 'partners/reference/api' },
                { label: 'Widget', slug: 'partners/reference/widget' },
                { label: 'Events & webhook payloads', slug: 'partners/reference/events' },
              ],
            },
          ],
        },
        {
          label: 'For administrators',
          items: [
            { label: 'Getting started', slug: 'admins/getting-started' },
            { label: 'Manage clauses', slug: 'admins/clauses' },
            { label: 'Review consent', slug: 'admins/consent-overview' },
            { label: 'Manage webhooks', slug: 'admins/webhooks' },
            { label: 'Audit trail', slug: 'admins/audit-trail' },
          ],
        },
      ],
    }),
  ],
});
