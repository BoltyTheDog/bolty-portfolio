# Bolty

https://bolty.website, plain HTML, CSS and JavaScript. No packages needed.

- `npm run build` writes the finished site to `dist/`
- `npm run dev` builds it and shows it at http://127.0.0.1:4400

| What | Where |
|---|---|
| Texts, projects, jobs, skills | `cv-en.json`, `cv-es.json` |
| Few words of the page itself, credits | `content/words.json` |
| Page | `build.mjs`, `public/style.css`, `public/js/` |
| Clips, and lighter copies for phones | `public/projects/`, `tools/shrink.sh` |
| Point clouds | `public/clouds/`, shapes in `public/js/shapes.js` |
| Scripts that made clips, clouds and lettering | `tools/` |

A new project needs a clip and a picture in `public/projects/` (then run `tools/shrink.sh`), its lettering (`tools/names.py`) and a shape in `public/js/shapes.js`.
