import { FAQS } from '../data/faqs.ts';

export interface RouteSeoConfig {
  /** Normalized route key without trailing slash (except '/') */
  path: string;
  /** Canonical full URL on njuregroup.in */
  canonicalUrl: string;
  /** Output directory relative to dist/ ('' for root index.html) */
  outputDir: string;
  /** Page <title> (30-60 chars ideal) */
  title: string;
  /** Meta description (120-160 chars ideal) */
  description: string;
  /** OpenGraph / Twitter title */
  ogTitle: string;
  /** Page-specific Schema.org JSON-LD graph */
  jsonLd: Record<string, unknown>;
}

export const SITE_ORIGIN = 'https://njuregroup.in';



export const SEO_ROUTES: RouteSeoConfig[] = [
  {
    path: '/',
    canonicalUrl: `${SITE_ORIGIN}/`,
    outputDir: '',
    title: 'Njure Group – Enterprise Tech, Handloom & Clean Mobility',
    description:
      'Explore Njure Group in Kozhikode, Kerala: enterprise ITSM & Voice AI (Njure Tech), handloom heritage (Vastrathalam), Dozo hyperlocal trade, and B+ Energies.',
    ogTitle: 'Njure Group – Enterprise Tech, Handloom & Clean Mobility',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${SITE_ORIGIN}/#webpage`,
          url: `${SITE_ORIGIN}/`,
          name: 'Njure Group – Enterprise Tech, Handloom & Clean Mobility',
          description:
            'Corporate portal of Njure Group — a diversified enterprise ecosystem headquartered in Kozhikode, Kerala across enterprise software, handloom heritage, hyperlocal trade, and clean hybrid mobility.',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          about: { '@id': `${SITE_ORIGIN}/#corporation` },
          inLanguage: 'en-IN',
        },
        {
          '@type': 'FAQPage',
          '@id': `${SITE_ORIGIN}/#faq`,
          mainEntity: FAQS.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        },
      ],
    },
  },
  {
    path: '/about',
    canonicalUrl: `${SITE_ORIGIN}/about/`,
    outputDir: 'about',
    title: 'About Us – Njure Group Kerala Roots & Leadership',
    description:
      'Discover Njure Group’s story from Balussery, Kozhikode in Kerala, our founding ethos of human dignity, cultural stewardship, and enterprise leadership.',
    ogTitle: 'About Us – Njure Group Kerala Roots & Leadership',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'AboutPage',
          '@id': `${SITE_ORIGIN}/about/#webpage`,
          url: `${SITE_ORIGIN}/about/`,
          name: 'About Us – Njure Group Kerala Roots & Leadership',
          description:
            'Discover Njure Group’s story from Balussery, Kozhikode in Kerala, our founding ethos of human dignity, cultural stewardship, and enterprise leadership.',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          mainEntity: { '@id': `${SITE_ORIGIN}/#corporation` },
          inLanguage: 'en-IN',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'About Us', item: `${SITE_ORIGIN}/about/` },
          ],
        },
      ],
    },
  },
  {
    path: '/verticals',
    canonicalUrl: `${SITE_ORIGIN}/verticals/`,
    outputDir: 'verticals',
    title: 'Operating Verticals – Njure Tech, Vastrathalam, Dozo, B+',
    description:
      'Explore Njure Group’s four divisions: Njure Tech (SCRIBBLE-IT ITSM & Voice AI), Vastrathalam Kasavu handlooms, Dozo hyperlocal trade, and B+ Energies.',
    ogTitle: 'Operating Verticals – Njure Tech, Vastrathalam, Dozo, B+',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${SITE_ORIGIN}/verticals/#webpage`,
          url: `${SITE_ORIGIN}/verticals/`,
          name: 'Operating Verticals – Njure Tech, Vastrathalam, Dozo, B+',
          description:
            'Explore Njure Group’s four divisions: Njure Tech (SCRIBBLE-IT ITSM & Voice AI), Vastrathalam Kasavu handlooms, Dozo hyperlocal trade, and B+ Energies.',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          about: { '@id': `${SITE_ORIGIN}/#corporation` },
          inLanguage: 'en-IN',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Operating Verticals', item: `${SITE_ORIGIN}/verticals/` },
          ],
        },
      ],
    },
  },
  {
    path: '/vision',
    canonicalUrl: `${SITE_ORIGIN}/vision/`,
    outputDir: 'vision',
    title: 'Vision, Ethics & ESG Charter – Njure Group',
    description:
      'Read Njure Group’s Ethical Governance Charter, fair-wage commitments for Kerala handloom weavers, gig worker dignity standards, and green mobility roadmap.',
    ogTitle: 'Vision, Ethics & ESG Charter – Njure Group',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${SITE_ORIGIN}/vision/#webpage`,
          url: `${SITE_ORIGIN}/vision/`,
          name: 'Vision, Ethics & ESG Charter – Njure Group',
          description:
            'Read Njure Group’s Ethical Governance Charter, fair-wage commitments for Kerala handloom weavers, gig worker dignity standards, and green mobility roadmap.',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          about: { '@id': `${SITE_ORIGIN}/#corporation` },
          inLanguage: 'en-IN',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Vision & Impact', item: `${SITE_ORIGIN}/vision/` },
          ],
        },
      ],
    },
  },
  {
    path: '/careers',
    canonicalUrl: `${SITE_ORIGIN}/careers/`,
    outputDir: 'careers',
    title: 'Careers & Open Roles – Join Njure Group Kerala',
    description:
      'Apply for open roles at Njure Group in Kozhikode, Kerala across software engineering, textile merchandising, hyperlocal operations, and hybrid mobility R&D.',
    ogTitle: 'Careers & Open Roles – Join Njure Group Kerala',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${SITE_ORIGIN}/careers/#webpage`,
          url: `${SITE_ORIGIN}/careers/`,
          name: 'Careers & Open Roles – Join Njure Group Kerala',
          description:
            'Apply for open roles at Njure Group in Kozhikode, Kerala across software engineering, textile merchandising, hyperlocal operations, and hybrid mobility R&D.',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          about: { '@id': `${SITE_ORIGIN}/#corporation` },
          inLanguage: 'en-IN',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Careers', item: `${SITE_ORIGIN}/careers/` },
          ],
        },
      ],
    },
  },
  {
    path: '/contact',
    canonicalUrl: `${SITE_ORIGIN}/contact/`,
    outputDir: 'contact',
    title: 'Contact Njure Group – Kozhikode Corporate Desk',
    description:
      'Contact Njure Group in Vattoli Bazar, Balussery, Kozhikode, Kerala for enterprise partnerships, ITSM pilots, press, or investments at info@njuregroup.in.',
    ogTitle: 'Contact Njure Group – Kozhikode Corporate Desk',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ContactPage',
          '@id': `${SITE_ORIGIN}/contact/#webpage`,
          url: `${SITE_ORIGIN}/contact/`,
          name: 'Contact Njure Group – Kozhikode Corporate Desk',
          description:
            'Contact Njure Group in Vattoli Bazar, Balussery, Kozhikode, Kerala for enterprise partnerships, ITSM pilots, press, or investments at info@njuregroup.in.',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          mainEntity: { '@id': `${SITE_ORIGIN}/#corporation` },
          inLanguage: 'en-IN',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Contact', item: `${SITE_ORIGIN}/contact/` },
          ],
        },
      ],
    },
  },
];

export function normalizeRoutePath(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, '').toLowerCase();
  return cleaned === '' ? '/' : cleaned;
}

export function getRouteSeo(pathname: string): RouteSeoConfig {
  const normalized = normalizeRoutePath(pathname);
  return SEO_ROUTES.find((route) => route.path === normalized) || SEO_ROUTES[0];
}

export function isKnownRoute(pathname: string): boolean {
  return SEO_ROUTES.some((route) => route.path === normalizeRoutePath(pathname));
}
