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
| The 3D world: models, light and camera | `src/world/` |
| Job openings | `src/pages/CareersPage.tsx` |

## The 3D world

The backdrop is a real-time scene built with [three.js](https://threejs.org). Every object is modelled in code in `src/world/props.ts`. Devices without WebGL, and visitors with data saver on, get the still pictures in `public/world/` instead. The scene lowers its own resolution on slower devices and stops drawing when it is off screen.

Light and cloud detail come from [Poly Haven](https://polyhaven.com) sky photographs (CC0). Wood, brick, grass and water textures come from the three.js examples.
