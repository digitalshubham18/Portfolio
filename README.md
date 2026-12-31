# Shubham Kumar, portfolio (v2)

SHUBHAM.OS: a single page built with Vite and vanilla JavaScript. three.js (holographic neural sphere, scroll-morphing particles, bloom), GSAP (ScrollTrigger, SplitText), Lenis smooth scroll. Fonts (Space Grotesk, Inter Tight, JetBrains Mono) are self-hosted, so nothing loads from a CDN.

    npm install
    npm run dev        # local dev server
    npm run build      # production build into dist/
    npm run preview    # serve dist/ locally

Deploy: import the folder into Vercel (build command `npm run build`, output `dist`), or upload `dist/` to any static host. `dist/index.html` must be served over http, not opened from disk.

## Where to edit

| To change | File | Look for |
|---|---|---|
| Copy, projects, links, journey | index.html | the text itself (each project is an `<article class="case">`) |
| Colours, type, spacing | src/style.css | `:root` tokens |
| Where the galaxy sits per section (and its colours) | src/scene.js | `DESK` and `MOB` tables |
| Hero neural sphere | src/scene.js | `buildNeural` |
| Skills universe groups | index.html | `#toolset` (each `<dd>` is a comma-separated list; the 3D universe is built from it) |
| Tilt, reveals, universe, terminal typing | src/fx.js | one function each |
| Share images | tools/og.mjs | run with the dev server up: `node tools/og.mjs` |

Debug: add `?dpr=0.5` to the URL to pin WebGL resolution (handy on software renderers).

## Pages
- `/` the main experience
- `/projects/<slug>/` one static case-study page per project, generated at build time from `src/projects.json` (own title, description, canonical URL, structured data and share card; all listed in `sitemap.xml`)
- `404.html` shown by hosts for unknown URLs

See `DEPLOY.md` for hosting, environment variables and Search Console steps.

## Things you can plug in

**Project screenshots.** Put images in `src/assets/projects/` named after each project slug (`heritagehub`, `mediventra`, `tourease-ai`, `smart-mess`, `cgpa-tracker`; `.webp`, `.png` or `.jpg`, about 1600x1000, taken from the top of the page). They appear in a browser frame with a 3D tilt. Missing ones are simply skipped.

**Download CV.** Save your PDF as `public/Shubham-Kumar-CV.pdf`. The "Download CV" links (hero, menu![alt text](image.png), contact) appear automatically; without the file they are removed at build time, so there is never a dead link.

**Contact form.** Set `VITE_FORM_ENDPOINT` (for example a Formspree URL) to receive messages in your inbox. Without it, the form opens a pre-filled email to you. Honeypot field: `bot-field`.

**Intro (SHUBHAM.OS boot).** A warp starfield, an orbit ring and a glowing progress bar fill from 0 to 100% while SHUBHAM.OS assembles letter by letter and boot messages print, then a portal opens onto the neural sphere. It plays once per browser session (`sessionStorage.osBooted`), and is skipped for Back/Forward and `#hash` links. "Skip intro" (or Esc / Enter) is always available.

**Analytics.** Set `VITE_PLAUSIBLE_DOMAIN` or `VITE_GOATCOUNTER`. Cookie-free; also records CV downloads, live-demo clicks, case-study opens and form sends.

**Quality.** The 3D scene lowers its resolution, then switches to a lighter mode (no bloom, less dust) if frames run slow. `?quality=low` forces it, `?quality=high` disables the automatic downgrade.

**Performance.** three.js is split into its own chunk and loaded while the intro is playing, so the entry script is about 160 KB.

## Behaviour notes
- Reduced-motion users get no loader, no smooth scroll, no pin, and a static scene.
- No WebGL: gradient fallback for the background; the skills universe, terminal and everything else are plain HTML/CSS and still work.
- Resolution adapts automatically if frame time climbs.
