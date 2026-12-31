# Putting the site online

The whole site builds to static files in `dist/`, so any static host works. Vercel is the quickest.

## 1. Put the code on GitHub
Create a new repository, then from the project folder:

    git init
    git add .
    git commit -m "Portfolio v2"
    git branch -M main
    git remote add origin https://github.com/YOUR-USERNAME/portfolio.git
    git push -u origin main

(`node_modules`, `dist`, `.env` and the generated `projects/` folder are already git-ignored.)

## 2. Deploy

### Vercel
1. vercel.com, then Add New, Project, import the repository.
2. Framework preset: Vite (detected automatically). Build command `npm run build`, output `dist`.
3. Open Environment Variables and add the ones in the table below.
4. Deploy. Then Settings, Domains, add your own domain and follow the DNS instructions.

## 3. Environment variables

| Name | Value | Why |
|---|---|---|
| `VITE_SITE_URL` | `https://yourdomain.com` (no trailing slash) | Canonical links, share cards, structured data, sitemap. **Required for SEO.** |
| `VITE_FORM_ENDPOINT` | e.g. a Formspree URL | Optional. Delivers contact-form messages to your inbox; without it the form opens a pre-filled email. |
| `VITE_PLAUSIBLE_DOMAIN` or `VITE_GOATCOUNTER` | `yourdomain.com` / your GoatCounter code | Privacy-friendly visit counts. Optional, set one. |

Changing a variable needs a redeploy, because they are baked in at build time.

## 4. After it is live
1. Check the share card: paste a project link into LinkedIn's Post Inspector, or opengraph.xyz.
2. Google Search Console: add your domain, verify it (DNS record is easiest), then Sitemaps, submit `sitemap.xml`. Use URL Inspection on the home page and ask for indexing.
3. Bing Webmaster Tools can import the property straight from Search Console.
4. Open the site on a real phone and a mid-range laptop. If the 3D feels heavy, add `?quality=low` to the URL to see the lighter mode. The site also switches to it automatically when frames get slow.

## 5. Adding content later
- **Screenshots:** `src/assets/projects/<slug>.png` (slugs: heritagehub, mediventra, tourease-ai, smart-mess). They show on the home stage and on each case study.
- **Case-study writing:** edit `src/projects.json`. Fill `role`, `story` (a list of paragraphs) and `outcome`; the matching sections appear automatically.
- **CV:** save as `public/Shubham-Kumar-CV.pdf`; the download links appear on the next build.
- **Add a project:** add an entry to `src/projects.json`, a matching `<article class="case">` in `index.html`, a screenshot in `src/assets/projects/<slug>.webp`, and a share card in `public/og/<slug>.png` (`node tools/og.mjs` regenerates all share cards while the dev server runs).
