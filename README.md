# Linggau AI CDN

Auto-generated CDN assets for the Linggau AI Canvas deployment.

Source of truth: repo privat cuan74468-ux/linggau-ai-wrapper. Built by scripts/build-cdn.mjs. Do not edit files here by hand — changes will be overwritten on the next build.

| Berkas | Peran |
|---|---|
| bootstrap.js | pointer self-resolving (GitHub API -> jsDelivr @sha -> @main -> fastly) |
| app.js | bundle aplikasi (minify) |
| styles.css | gaya aplikasi (minify) |
| linggau-mark.svg | aset merek kecil |
| version.json | versi + commit sumber |

URL: https://cdn.jsdelivr.net/gh/cuan74468-ux/linggau-ai-cdn@main/<file>

Canvas shell references the @main branch URL and stays stable across releases — paste once. Build pipeline purges jsDelivr cache after each build.

Last build: 2027-01-01T02:07:12Z
