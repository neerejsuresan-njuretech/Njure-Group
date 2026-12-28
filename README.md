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
| The five businesses and their products | `src/data/verticals.ts` |
| Pictures of the games and Kadalas | `public/ventures/` |
| Home page questions and answers | `src/data/faqs.ts` |
| Page titles and search descriptions | `src/seo/routes.ts` |
| Christmas and New Year dates and greetings | `src/lib/season.ts` |
| Home page figures | `src/pages/HomePage.tsx` |
| The 3D world: models, light and camera | `src/world/` |
| Job openings | `src/pages/CareersPage.tsx` |

## The 3D world

Every object is modelled in code in `src/world/props.ts` and drawn live with [three.js](https://threejs.org).

Each of the six stops also has film-quality pictures in `public/world/photo/`: one wide, one tall, and a small mask of the lamplight for the flicker. They are path-traced (light is followed bounce by bounce, as in film effects) from the same models and the same camera. `src/world/photo.ts` projects each picture back onto the live models. A stop therefore looks like the film render, while the camera, flames, water and leaves still move. Between stops the live 3D takes over.

### How it stays quick

- The build writes every page out in full (`src/prerender.tsx`, `vite.config.ts`), so text and picture show before any script runs. `src/world/previews.ts` holds tiny blurred previews that travel inside the page.
- Pictures come first and follow the scroll straight away. The live 3D is only used on the home page. It starts after the page has loaded, runs in a background worker (`src/world/worker.ts`) and fades in when it is ready, so it can't hold up scrolling.
- Phones and tablets get a lighter version of the scene (`lite` in `src/world/scene.ts`).
- Very small devices, 2G, data saver, and devices that can't keep up stay with the pictures, which glide slowly and push forward with the scroll. Add `?3d=on` (which also shows what the 3D is doing) or `?3d=off` to the address to try either.
- Fonts are served from this site.

### Changing a scene

The pictures must match the models. After moving or changing anything that shows, make them again:

1. Run `npx vite --port 5199`, then `python3 tools/film/export.py`.
2. Run `python3 tools/film/render.py <stop 0-5> <wide|tall> 26 1.0 out.exr`. It needs `pip install bpy` (Blender) and the materials below, in the folder named by `FILM_LIB`.
3. Run `python3 tools/film/finish.py out.exr out.png mask.png`.
4. Save the picture and mask as `public/world/photo/<wide|tall>-<stop>.webp` and `...-<stop>-lamp.webp`.
5. For stop 0, also run `python3 tools/film/light.py`, which adds the flames for the first picture.

Tree and shrub positions, camera stops and lens settings are shared between `src/world/scene.ts` and `tools/film/render.py`. Change them in both.

### Credits

- Typefaces: Plus Jakarta Sans, Caveat and JetBrains Mono (SIL Open Font License, texts in `src/assets/fonts/`).
- Live textures (wood, brick, grass, water): the three.js examples (MIT).
- Film materials: [Filament](https://github.com/google/filament) sample textures (CC0), and rock and ground from [ambientCG](https://ambientcg.com) (CC0) as packaged with [Terrain3D](https://github.com/TokisanGames/Terrain3D).
- Sky and light: simulated in Blender.
