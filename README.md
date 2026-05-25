# fab-order-form

Customer order intake form for FAB JP card ordering business.

## Components
- `index.html` + `app.js` + `config.js` — static form, deploy to GitHub Pages
- `worker/` — Cloudflare Worker for JP site price proxy
- `apps-script/Code.gs` — Google Apps Script web app for submit endpoint

## Dev
See per-component README sections below as they're built.

## Deploy
1. Worker: `cd worker && wrangler deploy`
2. Apps Script: paste `apps-script/Code.gs` into script.google.com, deploy as Web App
3. Form: push to GitHub, enable Pages on main branch
4. Update `config.js` with deployed URLs
