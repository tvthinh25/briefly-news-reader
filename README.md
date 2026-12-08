# Briefly v2 — Mobile PWA

## Features
- Mobile-first responsive interface; installable on iPhone via Safari Add to Home Screen.
- Live RSS aggregation from Google News searches, Data Center Dynamics, NVIDIA Blog and The Register.
- Categories, search, saved stories, bilingual EN/VI view.
- Vietnamese translation endpoint using MyMemory public translation service.
- Quick sentence-extraction summary endpoint (clearly not generative AI).
- Feed refresh endpoint and 30-minute automatic refresh.
- PWA service worker and app manifest.

## Run locally
Node.js 18+
```bash
npm install
npm start
```
Open http://localhost:3000

## Show on iPhone
The app must be deployed to an HTTPS public URL before Safari can install it as a Home Screen web app:
1. Upload this folder to a Git repository.
2. Create a Node web service on Render, Railway, Fly.io or another Node hosting provider.
3. Build command: `npm install`
4. Start command: `npm start`
5. Open the deployed HTTPS URL in Safari on iPhone.
6. Tap Share → Add to Home Screen.

This source bundle is not yet hosted, so there is no public iPhone URL included.

## LinkedIn
LinkedIn restricts API access to personal feeds. This MVP does not scrape logged-in feeds or bypass access controls. It links to LinkedIn public content search. Full LinkedIn integration needs an approved LinkedIn developer app and granted permissions.

## Translation and summaries
Translation is generated from RSS title and description via MyMemory; availability and quotas may change. The current summary is extractive sentence selection, not an LLM-generated AI summary. Both work on available RSS snippets, not the complete publisher article. For a production-grade AI summary, connect a chosen LLM provider securely on the server and add rate limits/cache.

## Before production
Add provider keys via environment variables (never commit secrets), user authentication if sync is required, feed attribution review, translation caching, error monitoring, and a proper privacy policy.
