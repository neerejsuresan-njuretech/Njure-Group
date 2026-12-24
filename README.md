# Njure Group website

The source for [njuregroup.in](https://njuregroup.in), built with React, TypeScript, Vite and Tailwind CSS.

## Run it locally

```bash
npm ci
npm run dev      # http://localhost:3000
npm run lint     # type check
npm run build    # production files in dist/
```

Pushing to `main` builds the site and publishes it to GitHub Pages.

## Where to edit

| To change | Edit |
| --- | --- |
| The four businesses | `src/data/verticals.ts` |
| Home page questions and answers | `src/data/faqs.ts` |
| Page titles and search descriptions | `src/seo/routes.ts` |
| Christmas and New Year dates and greetings | `src/lib/season.ts` |
| Home page figures | `src/pages/HomePage.tsx` |
| Job openings | `src/pages/CareersPage.tsx` |
